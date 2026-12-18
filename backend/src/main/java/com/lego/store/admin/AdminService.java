package com.lego.store.admin;

import com.lego.store.admin.AdminDtos.*;
import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.catalog.LegoSet;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.common.PageResponse;
import com.lego.store.market.Deal;
import com.lego.store.market.DealRepository;
import com.lego.store.order.CustomerOrder;
import com.lego.store.order.OrderItem;
import com.lego.store.order.OrderRepository;
import com.lego.store.order.OrderStatus;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    /** Orders that brought money in. */
    static final Set<OrderStatus> REVENUE = EnumSet.of(OrderStatus.PAID, OrderStatus.ASSEMBLING, OrderStatus.SHIPPED, OrderStatus.DELIVERED);

    private final OrderRepository orders;
    private final UserRepository users;
    private final LegoSetRepository sets;
    private final DealRepository deals;

    @Transactional(readOnly = true)
    public Stats stats(int days, ZoneId zone) {
        days = Math.clamp(days, 7, 365);
        var today = LocalDate.now(zone);
        var from = today.minusDays(days - 1L);
        var since = from.atStartOfDay(zone).toInstant();
        var prevSince = from.minusDays(days).atStartOfDay(zone).toInstant();

        var all = orders.findByCreatedAtAfter(prevSince);
        var current = all.stream().filter(o -> !o.getCreatedAt().isBefore(since)).toList();
        var previous = all.stream().filter(o -> o.getCreatedAt().isBefore(since)).toList();
        var paid = current.stream().filter(o -> REVENUE.contains(o.getStatus())).toList();
        var paidBefore = previous.stream().filter(o -> REVENUE.contains(o.getStatus())).toList();

        var revenue = sum(paid);
        var revenueBefore = sum(paidBefore);
        var avg = paid.isEmpty() ? BigDecimal.ZERO : revenue.divide(BigDecimal.valueOf(paid.size()), 2, RoundingMode.HALF_UP);
        var avgBefore = paidBefore.isEmpty() ? BigDecimal.ZERO : revenueBefore.divide(BigDecimal.valueOf(paidBefore.size()), 2, RoundingMode.HALF_UP);
        long newUsers = users.countByCreatedAtAfter(since);
        long newUsersBefore = users.countByCreatedAtAfter(prevSince) - newUsers;

        // one point per day, empty days included, so the chart has no gaps
        var byDay = new TreeMap<LocalDate, BigDecimal[]>();
        for (var d = from; !d.isAfter(today); d = d.plusDays(1)) byDay.put(d, new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
        for (var o : paid) {
            var cell = byDay.get(LocalDate.ofInstant(o.getCreatedAt(), zone));
            if (cell == null) continue;
            cell[0] = cell[0].add(o.getTotal());
            cell[1] = cell[1].add(BigDecimal.ONE);
        }
        var series = byDay.entrySet().stream()
                .map(e -> new DayPoint(e.getKey(), e.getValue()[0].setScale(2, RoundingMode.HALF_UP), e.getValue()[1].longValue()))
                .toList();

        // best sellers and theme shares, from the price snapshot in each order line
        var items = paid.stream().flatMap(o -> o.getItems().stream()).toList();
        var setIds = items.stream().map(OrderItem::getSet).filter(Objects::nonNull).map(LegoSet::getId).collect(Collectors.toSet());
        var setsById = sets.findByIdIn(setIds).stream().collect(Collectors.toMap(LegoSet::getId, Function.identity()));
        record Acc(String name, String slug, String image, long[] qty, BigDecimal[] revenue) {}
        var top = new LinkedHashMap<String, Acc>();
        var themes = new LinkedHashMap<String, Object[]>();
        for (var i : items) {
            var line = i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity()));
            var key = i.getSlug() != null ? i.getSlug() : "parts";
            var acc = top.computeIfAbsent(key, k -> new Acc(i.getSlug() == null ? null : i.getName(), i.getSlug(),
                    i.getImageUrl(), new long[1], new BigDecimal[]{BigDecimal.ZERO}));
            acc.qty()[0] += i.getQuantity();
            acc.revenue()[0] = acc.revenue()[0].add(line);
            var set = i.getSet() == null ? null : setsById.get(i.getSet().getId());
            String theme = set == null ? "MOC parts" : set.getTheme().getName();
            String color = set == null ? "#9ca3af" : set.getTheme().getColor();
            var t = themes.computeIfAbsent(theme, k -> new Object[]{color, BigDecimal.ZERO});
            t[1] = ((BigDecimal) t[1]).add(line);
        }
        var topSets = top.values().stream()
                .sorted(Comparator.comparing((Acc a) -> a.revenue()[0]).reversed())
                .limit(8)
                .map(a -> new TopSet(a.name(), a.slug(), a.image(), a.qty()[0], a.revenue()[0].setScale(2, RoundingMode.HALF_UP)))
                .toList();
        var themeShares = themes.entrySet().stream()
                .map(e -> new ThemeShare(e.getKey(), (String) e.getValue()[0], ((BigDecimal) e.getValue()[1]).setScale(2, RoundingMode.HALF_UP)))
                .sorted(Comparator.comparing(ThemeShare::revenue).reversed())
                .toList();

        var byStatus = new EnumMap<OrderStatus, Long>(OrderStatus.class);
        for (var s : OrderStatus.values()) byStatus.put(s, 0L);
        current.forEach(o -> byStatus.merge(o.getStatus(), 1L, Long::sum));

        int year = Year.now().getValue();
        var lowStock = sets.findAll(Sort.by("stock")).stream().filter(s -> s.getStock() <= 5).limit(8)
                .map(s -> SetCard.of(s, year)).toList();

        return new Stats(days,
                new Kpi(revenue, change(revenue, revenueBefore)),
                new Kpi(BigDecimal.valueOf(paid.size()), change(BigDecimal.valueOf(paid.size()), BigDecimal.valueOf(paidBefore.size()))),
                new Kpi(avg, change(avg, avgBefore)),
                new Kpi(BigDecimal.valueOf(newUsers), change(BigDecimal.valueOf(newUsers), BigDecimal.valueOf(newUsersBefore))),
                series, topSets, themeShares, byStatus, lowStock,
                deals.countByStatus(Deal.Status.REQUESTED) + deals.countByStatus(Deal.Status.ACCEPTED),
                users.count());
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderRow> orders(String status, String q, int page, int size) {
        Collection<OrderStatus> statuses = status == null || status.isBlank() ? List.of(OrderStatus.values())
                : List.of(OrderStatus.valueOf(status.toUpperCase(Locale.ROOT)));
        var result = orders.adminSearch(statuses, like(q),
                PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100), Sort.by(Sort.Order.desc("createdAt"))));
        return PageResponse.of(result, o -> new OrderRow(o.getNumber(), o.getFullName() != null ? o.getFullName() : o.getCustomer().fullName(),
                o.getCustomer().getEmail(), o.getStatus(), o.getItems().stream().mapToInt(OrderItem::getQuantity).sum(),
                o.getTotal(), o.getPaymentMethod(), o.getCreatedAt()));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserRow> users(String q, int page, int size) {
        var result = users.search(like(q), PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100), Sort.by(Sort.Order.desc("createdAt"))));
        var ids = result.getContent().stream().map(User::getId).toList();
        Map<Long, Object[]> spent = ids.isEmpty() ? Map.of() : orders.spentBy(ids, REVENUE).stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> r));
        return PageResponse.of(result, u -> {
            var row = spent.get(u.getId());
            return new UserRow(u.getId(), u.getEmail(), u.fullName(), u.getHandle(), u.getRole(), u.getPoints(), u.isBlocked(),
                    row == null ? 0 : (Long) row[1], row == null ? BigDecimal.ZERO : (BigDecimal) row[2], u.getCreatedAt());
        });
    }

    @Transactional
    public UserRow changeUser(Long id, UserChange change, User me) {
        var user = users.findById(id).orElseThrow(() -> new NotFoundException("error.userNotFound"));
        if (user.getId().equals(me.getId()) && (change.role() != null && change.role() != user.getRole()
                || Boolean.TRUE.equals(change.blocked()))) {
            throw new BusinessException("error.adminSelf");
        }
        if (change.role() != null) user.setRole(change.role());
        if (change.blocked() != null) user.setBlocked(change.blocked());
        var row = orders.spentBy(List.of(id), REVENUE).stream().findFirst().orElse(null);
        return new UserRow(user.getId(), user.getEmail(), user.fullName(), user.getHandle(), user.getRole(), user.getPoints(),
                user.isBlocked(), row == null ? 0 : (Long) row[1], row == null ? BigDecimal.ZERO : (BigDecimal) row[2], user.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public SetEdit set(Long id) {
        var s = sets.findById(id).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        return new SetEdit(s.getId(), s.getSetNumber(), s.getSlug(), s.getName(), s.getTheme().getSlug(), s.getReleaseYear(),
                s.getPieces(), s.getMinifigs(), s.getAgeMin(), s.getPrice(), s.getOldPrice(), s.getStock(), s.getImageUrl(),
                s.getDescription(), s.isFeatured(), s.isExclusive(), s.getSoldCount());
    }

    private static String like(String q) {
        return q == null || q.isBlank() ? "" : "%" + q.strip().toLowerCase(Locale.ROOT) + "%";
    }

    private static BigDecimal sum(List<CustomerOrder> list) {
        return list.stream().map(CustomerOrder::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
    }

    private static Double change(BigDecimal now, BigDecimal before) {
        if (before.signum() == 0) return null;
        return now.subtract(before).multiply(BigDecimal.valueOf(100)).divide(before, 1, RoundingMode.HALF_UP).doubleValue();
    }
}
