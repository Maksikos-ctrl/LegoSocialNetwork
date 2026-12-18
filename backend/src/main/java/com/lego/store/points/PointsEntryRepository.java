package com.lego.store.points;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PointsEntryRepository extends JpaRepository<PointsEntry, Long> {
    List<PointsEntry> findTop50ByUserIdOrderByCreatedAtDesc(Long userId);
}
