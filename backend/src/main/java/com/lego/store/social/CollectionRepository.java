package com.lego.store.social;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface CollectionRepository extends JpaRepository<CollectionItem, Long> {

    @EntityGraph(attributePaths = {"set", "set.theme"})
    List<CollectionItem> findByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByUserIdAndSetId(Long userId, Long setId);

    Optional<CollectionItem> findByUserIdAndSetId(Long userId, Long setId);

    long countByUserId(Long userId);

    long countBySetId(Long setId);

    @Query("select coalesce(sum(c.set.pieces), 0) from CollectionItem c where c.user.id = :userId")
    long piecesOf(Long userId);

    @Query("select c.set.id from CollectionItem c where c.user.id = :userId")
    List<Long> setIdsOf(Long userId);

    @Query("select c.user.id, count(c) from CollectionItem c group by c.user.id order by count(c) desc")
    List<Object[]> topCollectors(Pageable pageable);
}
