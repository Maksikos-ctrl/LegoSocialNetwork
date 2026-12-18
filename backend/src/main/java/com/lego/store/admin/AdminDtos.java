package com.lego.store.admin;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.order.OrderStatus;
import com.lego.store.user.Role;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class AdminDtos {
    private AdminDtos() {}

    public record DayPoint(LocalDate date, BigDecimal revenue, long orders) {}

    public record TopSet(String name, String slug, String imageUrl, long quantity, BigDecimal revenue) {}

    public record ThemeShare(String theme, String color, BigDecimal revenue) {}

    /** Change against the previous period of the same length, in percent (null when there is nothing to compare). */
    public record Kpi(BigDecimal value, Double change) {}

    public record Stats(int days, Kpi revenue, Kpi orders, Kpi averageOrder, Kpi newCustomers,
                        List<DayPoint> series, List<TopSet> topSets, List<ThemeShare> themes,
                        Map<OrderStatus, Long> byStatus, List<SetCard> lowStock, long pendingDeals, long totalUsers) {}

    public record OrderRow(String number, String customer, String email, OrderStatus status, int items,
                           BigDecimal total, String paymentMethod, Instant createdAt) {}

    public record StatusChange(@NotNull OrderStatus status) {}

    public record UserRow(Long id, String email, String name, String handle, Role role, int points, boolean blocked,
                          long orders, BigDecimal spent, Instant createdAt) {}

    public record UserChange(Role role, Boolean blocked) {}

    public record SetEdit(Long id, String setNumber, String slug, String name, String themeSlug, int releaseYear, int pieces,
                          int minifigs, int ageMin, BigDecimal price, BigDecimal oldPrice, int stock, String imageUrl,
                          String description, boolean featured, boolean exclusive, int soldCount) {}
}
