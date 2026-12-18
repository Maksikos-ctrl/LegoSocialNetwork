package com.lego.store.moc;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface MocRepository extends JpaRepository<Moc, Long> {

    @EntityGraph(attributePaths = {"author", "baseSet"})
    Optional<Moc> findBySlug(String slug);

    @EntityGraph(attributePaths = {"author", "baseSet"})
    @Query("""
            select m from Moc m where (:q = '' or lower(m.title) like :q or lower(m.description) like :q)
            and (:author = '' or lower(m.author.handle) = :author)""")
    Page<Moc> search(String q, String author, Pageable pageable);

    @EntityGraph(attributePaths = "author")
    List<Moc> findByBaseSetId(Long setId);

    long countByAuthorId(Long authorId);

    @Query("select m.slug, m.createdAt from Moc m")
    List<Object[]> sitemap();
}
