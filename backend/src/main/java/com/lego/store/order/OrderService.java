package com.lego.store.order;

import com.lego.store.account.Address;
import com.lego.store.account.AddressRepository;
import com.lego.store.catalog.LegoSet;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.catalog.SetChanged;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.config.AppProperties;
import com.lego.store.order.OrderDtos.*;
import com.lego.store.payment.StripeGateway;
import com.lego.store.points.PointsReason;
import com.lego.store.points.PointsService;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class OrderService {

    private static final SecureRandom RANDOM = new SecureRandom();
    /** Points can lower the goods total down to this amount, never to zero (card processors need a minimum). */
    private static final BigDecimal MIN_PAYABLE = BigDecimal.ONE;

    private final LegoSetRepository sets;
    private final OrderRepository orders;
    private final UserRepository users;
    private final AddressRepository addresses;
    private final PointsService points;
    private final StripeGateway stripe;
    private final ApplicationEventPublisher events;
    private final AppProperties props;
    private final com.lego.store.moc.MocPartRepository parts;

    @Transactional(readOnly = true)
    public Quote quote(QuoteRequest req, User user) {
        int balance = user == null ? 0 : users.findById(user.getId()).map(User::getPoints).orElse(0);
        return price(req.items(), req.promoCode(), req.deliveryMethod(), req.usePoints() ? balance : 0, balance,
                loadSets(req.items()), loadParts(req.items()), false);
    }

    @Transactional
    public CheckoutResult checkout(CheckoutRequest req, User principal) {
        var customer = users.findById(principal.getId()).orElseThrow();
        boolean viaStripe = stripe.enabled();
        if (!viaStripe && (req.cardNumber() == null || req.cardNumber().isBlank())) {
            throw new BusinessException("validation.cardNumber");
        }
        var bySet = loadSets(req.items());
        var byPart = loadParts(req.items());
        var quote = price(req.items(), req.promoCode(), req.deliveryMethod(),
                req.usePoints() ? customer.getPoints() : 0, customer.getPoints(), bySet, byPart, true);

        var order = CustomerOrder.builder()
                .number(newNumber())
                .customer(customer)
                .subtotal(quote.subtotal())
                .discount(quote.discount())
                .shipping(quote.shipping())
                .total(quote.total())
                .promoCode(quote.promoCode())
                .pointsUsed(quote.pointsUsed())
                .pointsDiscount(quote.pointsDiscount())
                .fullName(req.fullName().trim())
                .phone(req.phone().trim())
                .country(req.country().trim())
                .city(req.city().trim())
                .street(req.street().trim())
                .postalCode(req.postalCode().trim())
                .deliveryMethod(req.deliveryMethod())
                .paymentMethod(viaStripe ? "stripe" : "card")
                .paymentLast4(viaStripe ? null : last4(req.cardNumber()))
                .build();

        // stock is reserved now and given back if the payment is cancelled
        for (var line : merge(req.items())) {
            if (line.partId() != null) {
                var part = byPart.get(line.partId());
                order.addItem(OrderItem.builder()
                        .setNumber(part.getPartNumber())
                        .name(partName(part))
                        .unitPrice(part.getUnitPrice())
                        .quantity(line.quantity())
                        .build());
                continue;
            }
            LegoSet set = bySet.get(line.setId());
            set.setStock(set.getStock() - line.quantity());
            set.setSoldCount(set.getSoldCount() + line.quantity());
            order.addItem(OrderItem.builder()
                    .set(set)
                    .setNumber(set.getSetNumber())
                    .slug(set.getSlug())
                    .name(set.getName())
                    .imageUrl(set.getImageUrl())
                    .unitPrice(set.getPrice())
                    .quantity(line.quantity())
                    .build());
        }
        if (quote.pointsUsed() > 0) {
            points.add(customer, -quote.pointsUsed(), PointsReason.REDEEM, order.getNumber());
        }
        if (req.saveAddress()) saveAddress(customer, req);

        String paymentUrl = null;
        if (viaStripe) {
            order.moveTo(OrderStatus.PENDING_PAYMENT);
            orders.save(order);
            var session = stripe.createSession(order, customer.getEmail(), LocaleContextHolder.getLocale().getLanguage());
            order.setStripeSessionId(session.id());
            paymentUrl = session.url();
        } else {
            order.moveTo(OrderStatus.PAID);
            orders.save(order);
            afterPaid(order);
        }
        return new CheckoutResult(OrderView.of(order), paymentUrl);
    }

    @Transactional(readOnly = true)
    public List<OrderView> myOrders(User customer) {
        return orders.findByCustomerIdOrderByCreatedAtDesc(customer.getId()).stream().map(OrderView::of).toList();
    }

    @Transactional(readOnly = true)
    public OrderView myOrder(String number, User customer) {
        return OrderView.of(find(number, customer));
    }

    /** Called when the customer comes back from Stripe Checkout; the webhook does the same in the background. */
    @Transactional
    public OrderView confirmStripe(String number, String sessionId, User customer) {
        var order = find(number, customer);
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT && stripe.enabled()
                && sessionId != null && sessionId.equals(order.getStripeSessionId())
                && stripe.isPaid(sessionId, number)) {
            markPaid(order);
        }
        return OrderView.of(order);
    }

    /** A fresh Stripe Checkout link for an order that is still waiting for payment. */
    @Transactional
    public PaymentLink payAgain(String number, User customer) {
        var order = find(number, customer);
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT || !stripe.enabled()) {
            throw new BusinessException("error.orderNotPayable");
        }
        if (order.getStripeSessionId() != null) stripe.expire(order.getStripeSessionId());
        var session = stripe.createSession(order, order.getCustomer().getEmail(), LocaleContextHolder.getLocale().getLanguage());
        order.setStripeSessionId(session.id());
        return new PaymentLink(session.url());
    }

    @Transactional
    public OrderView cancel(String number, User customer) {
        var order = find(number, customer);
        if (!order.getStatus().cancellable()) {
            throw new BusinessException("error.orderNotCancellable");
        }
        cancelInternal(order);
        return OrderView.of(order);
    }

    /** Admin moves an order along the timeline by hand, or cancels it (stock and points are returned). */
    @Transactional
    public OrderView adminMove(String number, OrderStatus next) {
        var order = orders.findByNumber(number).orElseThrow(() -> new NotFoundException("error.orderNotFound"));
        var current = order.getStatus();
        if (current == next) return OrderView.of(order);
        if (current == OrderStatus.CANCELLED || current == OrderStatus.DELIVERED) {
            throw new BusinessException("error.orderFinal");
        }
        if (next == OrderStatus.CANCELLED) {
            cancelInternal(order);
        } else if (next == OrderStatus.PAID && current == OrderStatus.PENDING_PAYMENT) {
            markPaid(order);
        } else if (next.ordinal() > current.ordinal() && current != OrderStatus.PENDING_PAYMENT) {
            if (next == OrderStatus.SHIPPED && order.getTrackingNumber() == null) order.setTrackingNumber(trackingNumber());
            order.moveTo(next);
            events.publishEvent(new OrderStatusChanged(order.getId(), next));
        } else {
            throw new BusinessException("error.orderStatusMove");
        }
        return OrderView.of(order);
    }

    @Transactional
    public void stripeCompleted(String number, String sessionId) {
        orders.findByNumber(number)
                .filter(o -> o.getStatus() == OrderStatus.PENDING_PAYMENT && sessionId.equals(o.getStripeSessionId()))
                .ifPresent(this::markPaid);
    }

    @Transactional
    public void stripeExpired(String number, String sessionId) {
        orders.findByNumber(number)
                .filter(o -> o.getStatus() == OrderStatus.PENDING_PAYMENT && sessionId.equals(o.getStripeSessionId()))
                .ifPresent(this::cancelInternal);
    }

    /**
     * Moves paid orders along the delivery timeline so a demo shop feels alive, and drops
     * unpaid Stripe orders after two hours.
     */
    @Transactional
    public int advanceTimeline(Instant now) {
        int moved = 0;
        for (var order : orders.findByStatusInAndStatusChangedAtBefore(
                List.of(OrderStatus.PENDING_PAYMENT), now.minus(Duration.ofHours(2)))) {
            cancelInternal(order);
            moved++;
        }
        if (!props.shop().demoProgress()) return moved;
        var steps = Map.of(
                OrderStatus.PAID, Duration.ofMinutes(1),
                OrderStatus.ASSEMBLING, Duration.ofMinutes(3),
                OrderStatus.SHIPPED, Duration.ofMinutes(10));
        for (var step : steps.entrySet()) {
            for (var order : orders.findByStatusInAndStatusChangedAtBefore(List.of(step.getKey()), now.minus(step.getValue()))) {
                var next = switch (order.getStatus()) {
                    case PAID -> OrderStatus.ASSEMBLING;
                    case ASSEMBLING -> OrderStatus.SHIPPED;
                    default -> OrderStatus.DELIVERED;
                };
                if (next == OrderStatus.SHIPPED) order.setTrackingNumber(trackingNumber());
                order.moveTo(next);
                events.publishEvent(new OrderStatusChanged(order.getId(), next));
                moved++;
            }
        }
        return moved;
    }

    private void markPaid(CustomerOrder order) {
        order.moveTo(OrderStatus.PAID);
        afterPaid(order);
    }

    private void afterPaid(CustomerOrder order) {
        // points are earned on what was actually paid for goods, shipping excluded
        var goods = order.getTotal().subtract(order.getShipping());
        int earned = points.earnedFor(goods.max(BigDecimal.ZERO));
        order.setPointsEarned(earned);
        points.add(order.getCustomer(), earned, PointsReason.PURCHASE, order.getNumber());
        events.publishEvent(new OrderStatusChanged(order.getId(), OrderStatus.PAID));
    }

    private void cancelInternal(CustomerOrder order) {
        boolean wasPaid = order.getStatus() == OrderStatus.PAID;
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT && order.getStripeSessionId() != null && stripe.enabled()) {
            stripe.expire(order.getStripeSessionId());
        }
        for (var item : order.getItems()) {
            var set = item.getSet();
            if (set == null) continue;
            int before = set.getStock();
            set.setStock(before + item.getQuantity());
            set.setSoldCount(Math.max(0, set.getSoldCount() - item.getQuantity()));
            events.publishEvent(new SetChanged(set.getId(), set.getPrice(), set.getPrice(), before, set.getStock()));
        }
        if (order.getPointsUsed() > 0) {
            points.add(order.getCustomer(), order.getPointsUsed(), PointsReason.REFUND, order.getNumber());
        }
        if (wasPaid && order.getPointsEarned() > 0) {
            points.add(order.getCustomer(), -order.getPointsEarned(), PointsReason.REFUND, order.getNumber());
            order.setPointsEarned(0);
        }
        order.moveTo(OrderStatus.CANCELLED);
        events.publishEvent(new OrderStatusChanged(order.getId(), OrderStatus.CANCELLED));
    }

    private CustomerOrder find(String number, User customer) {
        return orders.findByNumberAndCustomerId(number, customer.getId())
                .orElseThrow(() -> new NotFoundException("error.orderNotFound"));
    }

    private void saveAddress(User customer, CheckoutRequest req) {
        if (addresses.existsByUserIdAndStreetIgnoreCaseAndPostalCode(customer.getId(), req.street().trim(), req.postalCode().trim())) {
            return;
        }
        boolean first = addresses.findByUserIdOrderByPreferredDescIdDesc(customer.getId()).isEmpty();
        addresses.save(Address.builder()
                .user(customer)
                .label(req.city().trim())
                .fullName(req.fullName().trim())
                .phone(req.phone().trim())
                .country(req.country().trim())
                .city(req.city().trim())
                .street(req.street().trim())
                .postalCode(req.postalCode().trim())
                .preferred(first)
                .build());
    }

    private Map<Long, com.lego.store.moc.MocPart> loadParts(List<CartLine> lines) {
        var ids = lines.stream().map(CartLine::partId).filter(Objects::nonNull).collect(Collectors.toSet());
        if (ids.isEmpty()) return Map.of();
        var found = parts.findByIdIn(ids).stream().collect(Collectors.toMap(com.lego.store.moc.MocPart::getId, Function.identity()));
        if (found.size() != ids.size()) {
            throw new NotFoundException("error.partsUnavailable");
        }
        return found;
    }

    private static String partName(com.lego.store.moc.MocPart part) {
        return part.getName() + " · " + part.getColor();
    }

    private Map<Long, LegoSet> loadSets(List<CartLine> lines) {
        var ids = lines.stream().map(CartLine::setId).filter(Objects::nonNull).collect(Collectors.toSet());
        var found = sets.findAllById(ids).stream().collect(Collectors.toMap(LegoSet::getId, Function.identity()));
        if (found.size() != ids.size()) {
            throw new NotFoundException("error.setsUnavailable");
        }
        return found;
    }

    private Quote price(List<CartLine> rawLines, String promoCode, String deliveryMethod, int pointsToSpend,
                        int pointsBalance, Map<Long, LegoSet> bySet, Map<Long, com.lego.store.moc.MocPart> byPart, boolean strict) {
        var shop = props.shop();
        var lines = new ArrayList<QuoteLine>();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var line : merge(rawLines)) {
            if (line.partId() != null) {
                var part = byPart.get(line.partId());
                var partTotal = part.getUnitPrice().multiply(BigDecimal.valueOf(line.quantity()));
                subtotal = subtotal.add(partTotal);
                lines.add(new QuoteLine(null, part.getMoc().getSlug(), partName(part), null, part.getUnitPrice(),
                        line.quantity(), 999, partTotal, part.getId()));
                continue;
            }
            var set = bySet.get(line.setId());
            int qty = line.quantity();
            if (qty > set.getStock()) {
                if (strict) {
                    throw new BusinessException("error.lowStock", set.getName(), set.getStock());
                }
                qty = Math.max(set.getStock(), 0);
            }
            var lineTotal = set.getPrice().multiply(BigDecimal.valueOf(qty));
            subtotal = subtotal.add(lineTotal);
            lines.add(new QuoteLine(set.getId(), set.getSlug(), set.getName(), set.getImageUrl(),
                    set.getPrice(), qty, set.getStock(), lineTotal, null));
        }

        var promo = findPromo(promoCode);
        if (strict && promoCode != null && !promoCode.isBlank() && promo.isEmpty()) {
            throw new BusinessException("error.promoNotFound");
        }
        final BigDecimal goodsTotal = subtotal;
        BigDecimal discount = promo.map(p -> percentOf(goodsTotal, p.percent())).orElse(BigDecimal.ZERO);
        BigDecimal afterDiscount = subtotal.subtract(discount);

        int pointsUsed = points.usable(pointsToSpend, afterDiscount.subtract(MIN_PAYABLE));
        BigDecimal pointsDiscount = points.valueOf(pointsUsed);
        BigDecimal goods = afterDiscount.subtract(pointsDiscount);

        BigDecimal shipping;
        if (subtotal.signum() == 0 || "pickup".equals(deliveryMethod)) shipping = BigDecimal.ZERO;
        else if ("express".equals(deliveryMethod)) shipping = shop.expressCost();
        else shipping = afterDiscount.compareTo(shop.freeShippingThreshold()) >= 0 ? BigDecimal.ZERO : shop.shippingCost();
        BigDecimal total = goods.add(shipping).setScale(2, RoundingMode.HALF_UP);

        return new Quote(lines, scale(subtotal), scale(discount), scale(shipping), total,
                promo.map(AppProperties.Promo::code).orElse(null),
                promo.map(AppProperties.Promo::percent).orElse(null),
                shop.freeShippingThreshold(), shop.currency(),
                pointsBalance, pointsUsed, scale(pointsDiscount), points.earnedFor(goods.max(BigDecimal.ZERO)));
    }

    private static BigDecimal percentOf(BigDecimal subtotal, int percent) {
        return subtotal.multiply(BigDecimal.valueOf(percent)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private Optional<AppProperties.Promo> findPromo(String code) {
        if (code == null || code.isBlank()) return Optional.empty();
        return props.shop().promoCodes().stream()
                .filter(p -> p.code().equalsIgnoreCase(code.trim()))
                .findFirst();
    }

    /** Collapse duplicate lines for the same set or part. */
    private static List<CartLine> merge(List<CartLine> lines) {
        var merged = new LinkedHashMap<String, CartLine>();
        lines.forEach(l -> merged.merge((l.partId() != null ? "p" + l.partId() : "s" + l.setId()), l,
                (a, b) -> new CartLine(a.setId(), a.partId(), a.quantity() + b.quantity())));
        return List.copyOf(merged.values());
    }

    private static BigDecimal scale(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }

    private static String last4(String card) {
        var digits = card.replaceAll("\\D", "");
        return digits.substring(digits.length() - 4);
    }

    private static String newNumber() {
        return "BH-" + (100000 + RANDOM.nextInt(900000));
    }

    private static String trackingNumber() {
        return "BH" + (100000000 + RANDOM.nextInt(900000000)) + "SK";
    }
}
