package com.lego.store.chat;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @EntityGraph(attributePaths = "author")
    List<Comment> findTop200ByTargetTypeAndTargetIdOrderByCreatedAtAsc(Comment.Target type, Long targetId);

    long countByTargetTypeAndTargetId(Comment.Target type, Long targetId);

    @Query("select c.targetId, count(c) from Comment c where c.targetType = :type and c.targetId in :ids group by c.targetId")
    List<Object[]> countsFor(Comment.Target type, Collection<Long> ids);

    @Modifying
    @Query("delete from Comment c where c.targetType = :type and c.targetId = :targetId")
    void deleteByTarget(Comment.Target type, Long targetId);
}
