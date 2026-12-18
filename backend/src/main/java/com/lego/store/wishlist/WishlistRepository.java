package com.lego.store.wishlist;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WishlistRepository extends JpaRepository<WishlistItem, Long> {

    @EntityGraph(attributePaths = {"set", "set.theme"})
    List<WishlistItem> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<WishlistItem> findByUserIdAndSetId(Long userId, Long setId);

    @EntityGraph(attributePaths = {"user", "set"})
    List<WishlistItem> findBySetIdAndNotifyPriceTrue(Long setId);

    @EntityGraph(attributePaths = {"user", "set"})
    List<WishlistItem> findBySetIdAndNotifyStockTrue(Long setId);

    long countBySetId(Long setId);
}
