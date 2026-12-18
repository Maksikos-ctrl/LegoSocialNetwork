package com.lego.store.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ThemeRepository extends JpaRepository<Theme, Long> {
    Optional<Theme> findBySlug(String slug);

    Optional<Theme> findByRebrickableId(Integer rebrickableId);

    @Query("select t, count(s) from Theme t left join LegoSet s on s.theme = t group by t order by count(s) desc, t.name")
    List<Object[]> findAllWithSetCount();
}
