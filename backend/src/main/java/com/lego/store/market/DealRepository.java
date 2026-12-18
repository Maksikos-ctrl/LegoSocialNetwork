package com.lego.store.market;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface DealRepository extends JpaRepository<Deal, Long> {

    @EntityGraph(attributePaths = {"listing", "listing.set", "buyer", "seller"})
    @Query("select d from Deal d where d.buyer.id = :userId or d.seller.id = :userId order by d.createdAt desc")
    List<Deal> involving(Long userId);

    List<Deal> findByListingIdAndStatus(Long listingId, Deal.Status status);

    boolean existsByListingIdAndBuyerIdAndStatusIn(Long listingId, Long buyerId, List<Deal.Status> statuses);

    @Query("select coalesce(avg(d.rating), 0), count(d.rating) from Deal d where d.seller.id = :sellerId and d.rating is not null")
    List<Object[]> ratingOf(Long sellerId);

    long countBySellerIdAndStatus(Long sellerId, Deal.Status status);

    @EntityGraph(attributePaths = {"buyer", "listing", "listing.set"})
    List<Deal> findTop20BySellerIdAndRatingNotNullOrderByReviewedAtDesc(Long sellerId);

    long countByStatus(Deal.Status status);
}
