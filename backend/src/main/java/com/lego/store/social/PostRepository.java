package com.lego.store.social;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;

public interface PostRepository extends JpaRepository<Post, Long> {

    @EntityGraph(attributePaths = {"author", "set"})
    Page<Post> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"author", "set"})
    Page<Post> findByAuthorIdInOrderByCreatedAtDesc(Collection<Long> authorIds, Pageable pageable);

    @EntityGraph(attributePaths = {"author", "set"})
    Page<Post> findByAuthorIdOrderByCreatedAtDesc(Long authorId, Pageable pageable);

    @EntityGraph(attributePaths = {"author", "set"})
    Page<Post> findBySetSlugOrderByCreatedAtDesc(String slug, Pageable pageable);

    long countByAuthorId(Long authorId);

    @Query("select coalesce(sum(p.likeCount), 0) from Post p where p.author.id = :authorId")
    long likesOf(Long authorId);
}
