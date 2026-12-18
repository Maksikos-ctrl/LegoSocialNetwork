package com.lego.store.payment;

import com.lego.store.config.AppProperties;
import com.lego.store.order.CustomerOrder;
import com.stripe.exception.StripeException;
import com.stripe.model.Coupon;
import com.stripe.model.Event;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.CouponCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Thin wrapper around Stripe Checkout (hosted payment page). Only used when STRIPE_SECRET_KEY is set;
 * otherwise the shop falls back to its built-in demo card payment.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class StripeGateway {

    private final AppProperties props;

    public boolean enabled() {
        return props.stripe() != null && props.stripe().enabled();
    }

    public record CheckoutSession(String id, String url) {}

    public CheckoutSession createSession(CustomerOrder order, String email, String lang) {
        var options = options();
        String currency = props.shop().currency().toLowerCase();
        String base = props.frontendUrl().replaceAll("/+$", "");
        var params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setClientReferenceId(order.getNumber())
                .putMetadata("orderNumber", order.getNumber())
                .setCustomerEmail(email)
                .setLocale(locale(lang))
                .setExpiresAt(Instant.now().plus(60, ChronoUnit.MINUTES).getEpochSecond())
                .setSuccessUrl(base + "/orders/" + order.getNumber() + "?paid=1&session_id={CHECKOUT_SESSION_ID}")
                .setCancelUrl(base + "/orders/" + order.getNumber() + "?cancelled=1");

        for (var item : order.getItems()) {
            params.addLineItem(line(item.getName() + " (" + item.getSetNumber() + ")", item.getImageUrl(),
                    item.getUnitPrice(), item.getQuantity(), currency));
        }
        if (order.getShipping() != null && order.getShipping().signum() > 0) {
            params.addLineItem(line("Shipping: " + order.getDeliveryMethod(), null, order.getShipping(), 1, currency));
        }
        BigDecimal off = nz(order.getDiscount()).add(nz(order.getPointsDiscount()));
        try {
            if (off.signum() > 0) {
                var coupon = Coupon.create(CouponCreateParams.builder()
                        .setAmountOff(cents(off))
                        .setCurrency(currency)
                        .setDuration(CouponCreateParams.Duration.ONCE)
                        .setMaxRedemptions(1L)
                        .setName("Discount " + order.getNumber())
                        .build(), options);
                params.addDiscount(SessionCreateParams.Discount.builder().setCoupon(coupon.getId()).build());
            }
            var session = Session.create(params.build(), options);
            return new CheckoutSession(session.getId(), session.getUrl());
        } catch (StripeException e) {
            log.warn("Stripe session for {} failed: {}", order.getNumber(), e.getMessage());
            throw new PaymentException(e.getMessage());
        }
    }

    /** True when the Checkout Session belongs to the order and has been paid. */
    public boolean isPaid(String sessionId, String orderNumber) {
        try {
            var session = Session.retrieve(sessionId, options());
            return orderNumber.equals(session.getClientReferenceId()) && "paid".equals(session.getPaymentStatus());
        } catch (StripeException e) {
            log.warn("Could not verify Stripe session {}: {}", sessionId, e.getMessage());
            return false;
        }
    }

    public void expire(String sessionId) {
        try {
            var session = Session.retrieve(sessionId, options());
            if ("open".equals(session.getStatus())) session.expire(options());
        } catch (StripeException e) {
            log.debug("Could not expire Stripe session {}: {}", sessionId, e.getMessage());
        }
    }

    public Event parseWebhook(String payload, String signature) {
        try {
            return Webhook.constructEvent(payload, signature, props.stripe().webhookSecret());
        } catch (Exception e) {
            throw new PaymentException("Invalid webhook signature");
        }
    }

    private RequestOptions options() {
        return RequestOptions.builder().setApiKey(props.stripe().secretKey()).build();
    }

    private static SessionCreateParams.LineItem line(String name, String image, BigDecimal price, long qty, String currency) {
        var product = SessionCreateParams.LineItem.PriceData.ProductData.builder().setName(name);
        if (image != null && image.startsWith("https://")) product.addImage(image);
        return SessionCreateParams.LineItem.builder()
                .setQuantity(qty)
                .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                        .setCurrency(currency)
                        .setUnitAmount(cents(price))
                        .setProductData(product.build())
                        .build())
                .build();
    }

    private static SessionCreateParams.Locale locale(String lang) {
        return switch (lang == null ? "en" : lang) {
            case "sk" -> SessionCreateParams.Locale.SK;
            case "cs" -> SessionCreateParams.Locale.CS;
            case "ru" -> SessionCreateParams.Locale.RU;
            default -> SessionCreateParams.Locale.EN;
        };
    }

    private static long cents(BigDecimal v) {
        return v.movePointRight(2).setScale(0, java.math.RoundingMode.HALF_UP).longValueExact();
    }

    private static BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    public static class PaymentException extends RuntimeException {
        public PaymentException(String message) {
            super(message);
        }
    }
}
