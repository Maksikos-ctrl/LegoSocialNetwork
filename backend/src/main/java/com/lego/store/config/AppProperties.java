package com.lego.store.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String frontendUrl,
        Jwt jwt,
        Cors cors,
        Shop shop,
        Loyalty loyalty,
        Stripe stripe,
        Mail mail,
        Uploads uploads,
        Admin admin,
        Rebrickable rebrickable,
        Ai ai,
        Demo demo
) {
    /** Claude for the gift helper. Without a key the helper falls back to its own matching. */
    public record Ai(String apiKey, String model, String effort, int perMinute) {
        public boolean enabled() {
            return apiKey != null && !apiKey.isBlank();
        }
    }

    /** Demo collectors, MOCs and marketplace listings for an empty shop. */
    public record Demo(boolean community) {}

    public record Jwt(String secret, Duration expiration) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Shop(
            String currency,
            BigDecimal shippingCost,
            BigDecimal expressCost,
            BigDecimal freeShippingThreshold,
            List<Promo> promoCodes,
            /* moves orders through PAID → ASSEMBLING → SHIPPED → DELIVERED on a timer, for demos */
            boolean demoProgress
    ) {}

    public record Promo(String code, int percent) {}

    public record Loyalty(int perEuro, BigDecimal pointValue, int welcomeBonus, int reviewBonus) {}

    public record Stripe(String secretKey, String publishableKey, String webhookSecret) {
        public boolean enabled() {
            return secretKey != null && !secretKey.isBlank();
        }
    }

    public record Mail(String from, boolean enabled) {}

    public record Uploads(String dir, long maxBytes) {}

    public record Admin(String email, String password) {}

    public record Rebrickable(String apiKey, boolean importOnStartup, List<Integer> themeIds, int setsPerTheme) {}
}
