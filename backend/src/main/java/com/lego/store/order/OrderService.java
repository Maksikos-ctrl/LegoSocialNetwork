package com.lego.store.order;

import com.lego.store.catalog.LegoSet;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.config.AppProperties;
import com.lego.store.order.OrderDtos.*;
import com.lego.store.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final LegoSetRepository sets;
    private final OrderRepository orders;
    private final AppProperties props;

    @Transactional(readOnly = true)
    public Quote quote(QuoteRequest req) {
        return price(req.items(), req.promoCode(), loadSets(req.items()), false);
    }

    @Transactional
    public OrderView checkout(CheckoutRequest req, User customer) {
        var bySet = loadSets(req.items());
        var quote = price(req.items(), req.promoCode(), bySet, true);

        var order = CustomerOrder.builder()
                .number(newNumber())
                .customer(customer)
                .status(OrderStatus.PAID)
                .subtotal(quote.subtotal())
                .discount(quote.discount())
                .shipping(quote.shipping())
                .total(quote.total())
                .promoCode(quote.promoCode())
                .fullName(req.fullName().trim())
                .phone(req.phone().trim())
                .country(req.country().trim())
                .city(req.city().trim())
                .street(req.street().trim())
                .postalCode(req.postalCode().trim())
                .deliveryMethod(req.deliveryMethod())
                .paymentLast4(last4(req.cardNumber()))
                .build();

        for (var line : merge(req.items())) {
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
        return OrderView.of(orders.save(order));
    }

    @Transactional(readOnly = true)
    public List<OrderView> myOrders(User customer) {
        return orders.findByCustomerIdOrderByCreatedAtDesc(customer.getId()).stream().map(OrderView::of).toList();
    }

    @Transactional(readOnly = true)
    public OrderView myOrder(String number, User customer) {
        return orders.findByNumberAndCustomerId(number, customer.getId())
                .map(OrderView::of)
                .orElseThrow(() -> new NotFoundException("Order not found"));
    }

    private Map<Long, LegoSet> loadSets(List<CartLine> lines) {
        var ids = lines.stream().map(CartLine::setId).collect(Collectors.toSet());
        var found = sets.findAllById(ids).stream().collect(Collectors.toMap(LegoSet::getId, Function.identity()));
        if (found.size() != ids.size()) {
            throw new NotFoundException("Some sets in your cart are no longer available");
        }
        return found;
    }

    private Quote price(List<CartLine> rawLines, String promoCode, Map<Long, LegoSet> bySet, boolean strict) {
        var shop = props.shop();
        var lines = new ArrayList<QuoteLine>();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var line : merge(rawLines)) {
            var set = bySet.get(line.setId());
            int qty = line.quantity();
            if (qty > set.getStock()) {
                if (strict) {
                    throw new BusinessException("\"" + set.getName() + "\": only " + set.getStock() + " left in stock");
                }
                qty = Math.max(set.getStock(), 0);
            }
            var lineTotal = set.getPrice().multiply(BigDecimal.valueOf(qty));
            subtotal = subtotal.add(lineTotal);
            lines.add(new QuoteLine(set.getId(), set.getSlug(), set.getName(), set.getImageUrl(),
                    set.getPrice(), qty, set.getStock(), lineTotal));
        }

        var promo = findPromo(promoCode);
        if (strict && promoCode != null && !promoCode.isBlank() && promo.isEmpty()) {
            throw new BusinessException("Promo code not found");
        }
        BigDecimal discount = promo
                .map(p -> percentOf(lines, p.percent()))
                .orElse(BigDecimal.ZERO);
        BigDecimal afterDiscount = subtotal.subtract(discount);
        BigDecimal shipping = subtotal.signum() == 0 || afterDiscount.compareTo(shop.freeShippingThreshold()) >= 0
                ? BigDecimal.ZERO : shop.shippingCost();
        BigDecimal total = afterDiscount.add(shipping).setScale(2, RoundingMode.HALF_UP);

        return new Quote(lines, scale(subtotal), scale(discount), scale(shipping), total,
                promo.map(AppProperties.Promo::code).orElse(null),
                promo.map(AppProperties.Promo::percent).orElse(null),
                shop.freeShippingThreshold(), shop.currency());
    }

    private static BigDecimal percentOf(List<QuoteLine> lines, int percent) {
        var subtotal = lines.stream().map(QuoteLine::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return subtotal.multiply(BigDecimal.valueOf(percent)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private Optional<AppProperties.Promo> findPromo(String code) {
        if (code == null || code.isBlank()) return Optional.empty();
        return props.shop().promoCodes().stream()
                .filter(p -> p.code().equalsIgnoreCase(code.trim()))
                .findFirst();
    }

    /** Collapse duplicate lines for the same set. */
    private static List<CartLine> merge(List<CartLine> lines) {
        var merged = new LinkedHashMap<Long, Integer>();
        lines.forEach(l -> merged.merge(l.setId(), l.quantity(), Integer::sum));
        return merged.entrySet().stream().map(e -> new CartLine(e.getKey(), e.getValue())).toList();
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
}
