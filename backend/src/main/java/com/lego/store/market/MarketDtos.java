package com.lego.store.market;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.social.SocialDtos.CollectorRef;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class MarketDtos {
    private MarketDtos() {}

    public record SellerStats(double rating, long reviews, long sales) {}

    public record ListingView(Long id, SetCard set, CollectorRef seller, SellerStats sellerStats,
                              Listing.Condition condition, Listing.Kind kind, BigDecimal price, BigDecimal retailPrice,
                              String wants, String description, String location, String image, Listing.Status status,
                              boolean mine, long comments, Instant createdAt) {}

    public record ListingRequest(
            @NotNull Long setId,
            @NotNull Listing.Condition condition,
            @NotNull Listing.Kind kind,
            @DecimalMin("1.00") @DecimalMax("20000.00") BigDecimal price,
            @Size(max = 200) String wants,
            @Size(max = 1000) String description,
            @Size(max = 80) String location
    ) {}

    public record ListingUpdate(@DecimalMin("1.00") @DecimalMax("20000.00") BigDecimal price,
                                @Size(max = 1000) String description, Listing.Status status) {}

    public record DealRequest(@NotNull Deal.Type type, @Size(max = 500) String message) {}

    public record ReviewRequest(@Min(1) @Max(5) int rating, @Size(max = 500) String review) {}

    public record DealView(Long id, Long listingId, String setName, String setSlug, String imageUrl,
                           CollectorRef buyer, CollectorRef seller, boolean iAmSeller, Deal.Type type, BigDecimal price,
                           String message, Deal.Status status, Integer rating, String review, Instant createdAt) {}

    public record SellerReview(CollectorRef buyer, int rating, String review, String setName, Instant at) {}

    public record SellerProfile(CollectorRef seller, SellerStats stats, List<ListingView> listings, List<SellerReview> reviews) {}

    public record MyMarket(List<ListingView> listings, List<DealView> deals) {}

    public record SetOffers(long count, BigDecimal from) {}
}
