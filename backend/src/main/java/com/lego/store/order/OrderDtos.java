package com.lego.store.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record CartLine(@NotNull Long setId, @Min(1) @Max(20) int quantity) {}

    public record QuoteRequest(@NotEmpty @Valid List<CartLine> items, String promoCode) {}

    public record QuoteLine(Long setId, String slug, String name, String imageUrl,
                            BigDecimal unitPrice, int quantity, int available, BigDecimal lineTotal) {}

    public record Quote(List<QuoteLine> items, BigDecimal subtotal, BigDecimal discount, BigDecimal shipping,
                        BigDecimal total, String promoCode, Integer promoPercent, BigDecimal freeShippingThreshold,
                        String currency) {}

    public record CheckoutRequest(
            @NotEmpty @Valid List<CartLine> items,
            String promoCode,
            @NotBlank(message = "Please enter the recipient name") @Size(max = 120) String fullName,
            @NotBlank(message = "Please enter a phone number") @Size(max = 40) String phone,
            @NotBlank(message = "Please enter a country") String country,
            @NotBlank(message = "Please enter a city") String city,
            @NotBlank(message = "Please enter a street address") String street,
            @NotBlank(message = "Please enter a postal code") String postalCode,
            @NotBlank String deliveryMethod,
            @NotBlank(message = "Please enter a card number") @Pattern(regexp = "[0-9 ]{12,23}", message = "Invalid card number") String cardNumber
    ) {}

    public record OrderItemView(String slug, String setNumber, String name, String imageUrl,
                                BigDecimal unitPrice, int quantity) {
        static OrderItemView of(OrderItem i) {
            return new OrderItemView(i.getSlug(), i.getSetNumber(), i.getName(), i.getImageUrl(),
                    i.getUnitPrice(), i.getQuantity());
        }
    }

    public record OrderView(String number, OrderStatus status, Instant createdAt,
                            List<OrderItemView> items, BigDecimal subtotal, BigDecimal discount,
                            BigDecimal shipping, BigDecimal total, String promoCode,
                            String fullName, String city, String street, String postalCode, String country,
                            String deliveryMethod, String paymentLast4) {
        static OrderView of(CustomerOrder o) {
            return new OrderView(o.getNumber(), o.getStatus(), o.getCreatedAt(),
                    o.getItems().stream().map(OrderItemView::of).toList(),
                    o.getSubtotal(), o.getDiscount(), o.getShipping(), o.getTotal(), o.getPromoCode(),
                    o.getFullName(), o.getCity(), o.getStreet(), o.getPostalCode(), o.getCountry(),
                    o.getDeliveryMethod(), o.getPaymentLast4());
        }
    }
}
