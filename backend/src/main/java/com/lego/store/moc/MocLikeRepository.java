package com.lego.store.moc;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.Optional;
import java.util.Set;

public interface MocLikeRepository extends JpaRepository<MocLike, Long> {

    Optional<MocLike> findByMocIdAndUserId(Long mocId, Long userId);

    @Query("select l.moc.id from MocLike l where l.user.id = :userId and l.moc.id in :ids")
    Set<Long> likedAmong(Long userId, Collection<Long> ids);

    @Modifying
    @Query("delete from MocLike l where l.moc.id = :mocId")
    void deleteByMocId(Long mocId);
}
