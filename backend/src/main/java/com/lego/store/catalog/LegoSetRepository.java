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

    /** Autocomplete: set number and name prefixes first, then best sellers. */
    @Query("""
            select s from LegoSet s join fetch s.theme t
            where lower(s.name) like :contains or lower(s.setNumber) like :contains or lower(t.name) like :contains
            order by case when lower(s.setNumber) like :prefix then 0 when lower(s.name) like :prefix then 1 else 2 end,
                     s.soldCount desc""")
    List<LegoSet> suggest(String contains, String prefix, Pageable pageable);

    @EntityGraph(attributePaths = "theme")
    List<LegoSet> findByIdIn(java.util.Collection<Long> ids);

    @Query("select min(s.price) from LegoSet s")
    BigDecimal minPrice();

    @Query("select max(s.price) from LegoSet s")
    BigDecimal maxPrice();

    @Query("select max(s.pieces) from LegoSet s")
    Integer maxPieces();
}
