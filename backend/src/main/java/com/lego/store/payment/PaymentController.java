package com.lego.store.payment;

import com.lego.store.config.AppProperties;
import com.lego.store.order.OrderService;
import com.stripe.model.checkout.Session;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@Slf4j
@RestController
@RequiredArgsConstructor
@Tag(name = "Payments")
public class PaymentController {

    private final StripeGateway stripe;
    private final OrderService orders;
    private final AppProperties props;

    public record LoyaltyConfig(int perEuro, BigDecimal pointValue, int welcomeBonus, int reviewBonus) {}

    public record ShopConfig(String currency, boolean stripeEnabled, BigDecimal shippingCost, BigDecimal expressCost,
                             BigDecimal freeShippingThreshold, LoyaltyConfig loyalty) {}

    @GetMapping("/shop/config")
    public ShopConfig config() {
        var shop = props.shop();
        var l = props.loyalty();
        return new ShopConfig(shop.currency(), stripe.enabled(), shop.shippingCost(), shop.expressCost(),
                shop.freeShippingThreshold(), new LoyaltyConfig(l.perEuro(), l.pointValue(), l.welcomeBonus(), l.reviewBonus()));
    }

    /** Stripe webhook: checkout.session.completed marks the order paid, checkout.session.expired cancels it. */
    @PostMapping("/payments/stripe/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String payload,
                                        @RequestHeader(value = "Stripe-Signature", required = false) String signature) {
        if (!stripe.enabled() || signature == null) return ResponseEntity.badRequest().build();
        com.stripe.model.Event event;
        try {
            event = stripe.parseWebhook(payload, signature);
        } catch (StripeGateway.PaymentException e) {
            return ResponseEntity.badRequest().build();
        }
        var deserializer = event.getDataObjectDeserializer();
        Session session;
        try {
            session = (Session) deserializer.getObject().orElse(deserializer.deserializeUnsafe());
        } catch (Exception e) {
            log.debug("Ignoring Stripe event {}", event.getType());
            return ResponseEntity.ok().build();
        }
        String number = session.getClientReferenceId();
        if (number == null) return ResponseEntity.ok().build();
        switch (event.getType()) {
            case "checkout.session.completed", "checkout.session.async_payment_succeeded" -> {
                if ("paid".equals(session.getPaymentStatus())) orders.stripeCompleted(number, session.getId());
            }
            case "checkout.session.expired", "checkout.session.async_payment_failed" ->
                    orders.stripeExpired(number, session.getId());
            default -> { }
        }
        return ResponseEntity.ok().build();
    }
}
