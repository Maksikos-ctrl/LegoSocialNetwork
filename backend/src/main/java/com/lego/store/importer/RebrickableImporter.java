package com.lego.store.importer;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.lego.store.catalog.*;
import com.lego.store.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Imports real LEGO sets from the Rebrickable API (https://rebrickable.com/api/).
 * Rebrickable has no prices, so a price is estimated from the piece count.
 * Enabled when app.rebrickable.api-key is set.
 */
@Slf4j
@Component
@Order(2)
public class RebrickableImporter implements ApplicationRunner {

    private static final String[] COLORS = {"#facc15", "#f97316", "#3b82f6", "#22c55e", "#a855f7", "#ef4444", "#14b8a6"};

    private final RestClient client;
    private final AppProperties.Rebrickable props;
    private final ThemeRepository themes;
    private final LegoSetRepository sets;

    public RebrickableImporter(RestClient.Builder builder, AppProperties properties,
                               ThemeRepository themes, LegoSetRepository sets) {
        this.props = properties.rebrickable();
        this.themes = themes;
        this.sets = sets;
        this.client = builder.baseUrl("https://rebrickable.com/api/v3/lego")
                .defaultHeader("Authorization", "key " + (props == null ? "" : props.apiKey()))
                .build();
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RbTheme(int id, String name) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RbSet(@JsonProperty("set_num") String setNum, String name, int year,
                 @JsonProperty("num_parts") int numParts, @JsonProperty("set_img_url") String imageUrl) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record RbPage(List<RbSet> results) {}

    public boolean enabled() {
        return props != null && props.apiKey() != null && !props.apiKey().isBlank();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (enabled() && props.importOnStartup()) {
            int total = 0;
            for (Integer themeId : props.themeIds()) {
                total += importTheme(themeId, props.setsPerTheme());
            }
            log.info("Rebrickable import finished: {} new sets", total);
        }
    }

    @Transactional
    public int importTheme(int rebrickableThemeId, int limit) {
        if (!enabled()) throw new IllegalStateException("Rebrickable API key is not configured");
        try {
            var rbTheme = client.get().uri("/themes/{id}/", rebrickableThemeId).retrieve().body(RbTheme.class);
            var theme = themes.findByRebrickableId(rebrickableThemeId)
                    .or(() -> themes.findBySlug(Slugs.of(rbTheme.name())))
                    .orElseGet(() -> themes.save(Theme.builder()
                            .slug(Slugs.of(rbTheme.name()))
                            .name(rbTheme.name())
                            .tagline("Наборы серии " + rbTheme.name())
                            .color(COLORS[Math.floorMod(rebrickableThemeId, COLORS.length)])
                            .rebrickableId(rebrickableThemeId)
                            .build()));

            var page = client.get()
                    .uri(u -> u.path("/sets/")
                            .queryParam("theme_id", rebrickableThemeId)
                            .queryParam("min_parts", 150)
                            .queryParam("ordering", "-year")
                            .queryParam("page_size", Math.clamp(limit, 1, 100))
                            .build())
                    .retrieve().body(RbPage.class);

            int created = 0;
            for (var s : page == null ? List.<RbSet>of() : page.results()) {
                if (s.imageUrl() == null || sets.existsBySetNumber(s.setNum())) continue;
                var price = estimatePrice(s.numParts());
                sets.save(LegoSet.builder()
                        .setNumber(s.setNum())
                        .slug(Slugs.of(s.name(), s.setNum().replaceAll("-\\d+$", "")))
                        .name(s.name())
                        .theme(theme)
                        .releaseYear(s.year())
                        .pieces(s.numParts())
                        .ageMin(s.numParts() > 2000 ? 18 : s.numParts() > 800 ? 12 : 8)
                        .price(price)
                        .stock(5 + Math.floorMod(s.setNum().hashCode(), 30))
                        .imageUrl(s.imageUrl())
                        .description("Набор " + s.name() + " (" + s.setNum() + ") из серии " + theme.getName()
                                + ": " + s.numParts() + " деталей, " + s.year() + " год.")
                        .build());
                created++;
            }
            return created;
        } catch (RestClientException e) {
            log.warn("Rebrickable import for theme {} failed: {}", rebrickableThemeId, e.getMessage());
            return 0;
        }
    }

    /** About 0.11 per piece, rounded to a "x9.99" shelf price. */
    static BigDecimal estimatePrice(int pieces) {
        double raw = Math.max(9.99, pieces * 0.11);
        double shelf = Math.ceil(raw / 10.0) * 10 - 0.01;
        return BigDecimal.valueOf(shelf).setScale(2, RoundingMode.HALF_UP);
    }
}
