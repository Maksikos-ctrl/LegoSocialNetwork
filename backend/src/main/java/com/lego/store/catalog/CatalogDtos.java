package com.lego.store.catalog;

import com.lego.store.config.LocaleConfig;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record ThemeView(Long id, String slug, String name, String tagline, String color, long setCount) {
        static ThemeView of(Theme t, long count) {
            return new ThemeView(t.getId(), t.getSlug(), t.getName(),
                    LocaleConfig.localized(t.getTagline(), t.getTaglineI18n()), t.getColor(), count);
        }
    }

    public record ThemeRef(String slug, String name, String color) {
        public static ThemeRef of(Theme t) {
            return new ThemeRef(t.getSlug(), t.getName(), t.getColor());
        }
    }

    public record SetCard(
            Long id, String setNumber, String slug, String name, ThemeRef theme,
            int releaseYear, int pieces, int minifigs, int ageMin,
            BigDecimal price, BigDecimal oldPrice, int discountPercent,
            int stock, String imageUrl, boolean featured, boolean exclusive, boolean isNew,
            double rating, int reviewCount
    ) {
        public static SetCard of(LegoSet s, int currentYear) {
            return new SetCard(s.getId(), s.getSetNumber(), s.getSlug(), s.getName(), ThemeRef.of(s.getTheme()),
                    s.getReleaseYear(), s.getPieces(), s.getMinifigs(), s.getAgeMin(),
                    s.getPrice(), s.onSale() ? s.getOldPrice() : null, s.discountPercent(),
                    s.getStock(), s.getImageUrl(), s.isFeatured(), s.isExclusive(),
                    s.getReleaseYear() >= currentYear - 1,
                    s.getRating(), s.getReviewCount());
        }
    }

    public record SetDetails(SetCard set, String description, List<SetCard> related) {}

    public record FacetsView(BigDecimal minPrice, BigDecimal maxPrice, int maxPieces, List<ThemeView> themes) {}

    public record SetUpsertRequest(
            @NotBlank String setNumber,
            @NotBlank String name,
            @NotBlank String themeSlug,
            @Min(1949) int releaseYear,
            @PositiveOrZero int pieces,
            @PositiveOrZero int minifigs,
            @Min(1) @Max(18) int ageMin,
            @NotNull @Positive BigDecimal price,
            @Positive BigDecimal oldPrice,
            @PositiveOrZero int stock,
            String imageUrl,
            String description,
            boolean featured,
            boolean exclusive
    ) {}
}
