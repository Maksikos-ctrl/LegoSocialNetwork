package com.lego.store.moc;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface MocPartRepository extends JpaRepository<MocPart, Long> {

    @EntityGraph(attributePaths = "moc")
    List<MocPart> findByIdIn(Collection<Long> ids);
}
