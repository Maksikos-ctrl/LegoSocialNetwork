package com.lego.store.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    /** A set ({@code setId}, up to 20) or a single part of a MOC's parts list ({@code partId}, up to 999). */
    public record CartLine(Long setId, Long partId, @Min(1) @Max(999) int quantity) {
        public CartLine(Long setId, int quantity) {
            this(setId, null, quantity);
        }

        @AssertTrue(message = "{validation.cartLine}")
        public boolean isValidLine() {
            return (setId == null) != (partId == null) && (partId != null || quantity <= 20);
        }
    }

    public record QuoteRequest(@NotEmpty @Valid List<CartLine> items, String promoCode,
                               String deliveryMethod, boolean usePoints) {}

    public record QuoteLine(Long setId, String slug, String name, String imageUrl,
                            BigDecimal unitPrice, int quantity, int available, BigDecimal lineTotal, Long partId) {}

    public record Quote(List<QuoteLine> items, BigDecimal subtotal, BigDecimal discount, BigDecimal shipping,
                        BigDecimal total, String promoCode, Integer promoPercent, BigDecimal freeShippingThreshold,
                        String currency, int pointsBalance, int pointsUsed, BigDecimal pointsDiscount,
                        int pointsToEarn) {}

    public record CheckoutRequest(
            @NotEmpty @Valid List<CartLine> items,
            String promoCode,
            @NotBlank(message = "{validation.fullName}") @Size(max = 120) String fullName,
            @NotBlank(message = "{validation.phone}") @Size(max = 40) String phone,
            @NotBlank(message = "{validation.country}") String country,
            @NotBlank(message = "{validation.city}") String city,
            @NotBlank(message = "{validation.street}") String street,
            @NotBlank(message = "{validation.postalCode}") String postalCode,
            @NotBlank String deliveryMethod,
            /* only used by the built-in demo payment when Stripe is not configured */
            @Pattern(regexp = "[0-9 ]{12,23}", message = "{validation.cardInvalid}") String cardNumber,
            boolean usePoints,
            boolean saveAddress
    ) {}

    public record OrderItemView(Long setId, String slug, String setNumber, String name, String imageUrl,
                                BigDecimal unitPrice, int quantity) {
        public static OrderItemView of(OrderItem i) {
            return new OrderItemView(i.getSet() == null ? null : i.getSet().getId(), i.getSlug(), i.getSetNumber(),
                    i.getName(), i.getImageUrl(), i.getUnitPrice(), i.getQuantity());
        }
    }

    public record TimelineStep(OrderStatus status, Instant at) {}

    public record OrderView(String number, OrderStatus status, Instant createdAt,
                            List<OrderItemView> items, BigDecimal subtotal, BigDecimal discount,
                            BigDecimal shipping, BigDecimal total, String promoCode,
                            String fullName, String phone, String city, String street, String postalCode, String country,
                            String deliveryMethod, String paymentMethod, String paymentLast4, String trackingNumber,
                            int pointsUsed, BigDecimal pointsDiscount, int pointsEarned,
                            List<TimelineStep> timeline, boolean cancellable) {
        public static OrderView of(CustomerOrder o) {
            return new OrderView(o.getNumber(), o.getStatus(), o.getCreatedAt(),
                    o.getItems().stream().map(OrderItemView::of).toList(),
                    o.getSubtotal(), o.getDiscount(), o.getShipping(), o.getTotal(), o.getPromoCode(),
                    o.getFullName(), o.getPhone(), o.getCity(), o.getStreet(), o.getPostalCode(), o.getCountry(),
                    o.getDeliveryMethod(), o.getPaymentMethod(), o.getPaymentLast4(), o.getTrackingNumber(),
                    o.getPointsUsed(), o.getPointsDiscount() == null ? BigDecimal.ZERO : o.getPointsDiscount(),
                    o.getPointsEarned(),
                    o.getTimeline().stream().map(e -> new TimelineStep(e.getStatus(), e.getAt())).toList(),
                    o.getStatus().cancellable());
        }
    }

    /** Result of checkout: the order, plus a Stripe Checkout URL when the customer still has to pay. */
    public record CheckoutResult(OrderView order, String paymentUrl) {}

    public record PaymentLink(String paymentUrl) {}
}
