package com.lego.store.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Jwt jwt,
        Cors cors,
        Shop shop,
        Admin admin,
        Rebrickable rebrickable
) {
    public record Jwt(String secret, Duration expiration) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Shop(
            String currency,
            BigDecimal shippingCost,
            BigDecimal freeShippingThreshold,
            List<Promo> promoCodes
    ) {}

    public record Promo(String code, int percent) {}

    public record Admin(String email, String password) {}

    public record Rebrickable(String apiKey, boolean importOnStartup, List<Integer> themeIds, int setsPerTheme) {}
}
