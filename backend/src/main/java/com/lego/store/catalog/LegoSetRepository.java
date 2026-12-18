package com.lego.store.catalog;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface LegoSetRepository extends JpaRepository<LegoSet, Long>, JpaSpecificationExecutor<LegoSet> {

    @EntityGraph(attributePaths = "theme")
    Optional<LegoSet> findBySlug(String slug);

    boolean existsBySetNumber(String setNumber);

    Optional<LegoSet> findBySetNumber(String setNumber);

    @EntityGraph(attributePaths = "theme")
    List<LegoSet> findByFeaturedTrueOrderBySoldCountDesc(Pageable pageable);

    @EntityGraph(attributePaths = "theme")
    List<LegoSet> findByThemeIdAndIdNotOrderByRatingDesc(Long themeId, Long id, Pageable pageable);

    @Query("select min(s.price) from LegoSet s")
    BigDecimal minPrice();

    @Query("select max(s.price) from LegoSet s")
    BigDecimal maxPrice();

    @Query("select max(s.pieces) from LegoSet s")
    Integer maxPieces();
}
