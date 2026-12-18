package com.lego.store.market;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long> {

    @EntityGraph(attributePaths = {"seller", "set", "set.theme"})
    @Query("""
            select l from Listing l where l.status in :statuses
            and (:q = '' or lower(l.set.name) like :q or lower(l.set.setNumber) like :q or lower(l.set.theme.name) like :q)
            and (:setSlug = '' or l.set.slug = :setSlug)
            and (:theme = '' or l.set.theme.slug = :theme)
            and l.kind in :kinds and l.condition in :conditions
            and (:seller = '' or lower(l.seller.handle) = :seller)""")
    Page<Listing> search(Collection<Listing.Status> statuses, String q, String setSlug, String theme,
                         Collection<Listing.Kind> kinds, Collection<Listing.Condition> conditions, String seller, Pageable pageable);

    @EntityGraph(attributePaths = {"seller", "set", "set.theme"})
    List<Listing> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

    @Query("select count(l), min(l.price) from Listing l where l.set.id = :setId and l.status = com.lego.store.market.Listing.Status.ACTIVE")
    List<Object[]> offersFor(Long setId);

    long countBySellerIdAndStatus(Long sellerId, Listing.Status status);

    @Query("select l.id, l.createdAt from Listing l where l.status = com.lego.store.market.Listing.Status.ACTIVE")
    List<Object[]> sitemap();

}
