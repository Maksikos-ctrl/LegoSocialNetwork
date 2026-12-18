package com.lego.store.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    Page<Review> findBySetIdOrderByCreatedAtDesc(Long setId, Pageable pageable);

    boolean existsBySetIdAndAuthorId(Long setId, Long authorId);

    @Query("select coalesce(avg(r.rating), 0) from Review r where r.set.id = :setId")
    double averageFor(Long setId);

    long countBySetId(Long setId);
}
