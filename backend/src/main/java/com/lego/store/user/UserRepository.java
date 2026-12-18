package com.lego.store.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByHandleIgnoreCase(String handle);

    boolean existsByHandleIgnoreCase(String handle);

    java.util.List<User> findByHandleIsNull();

    @org.springframework.data.jpa.repository.Query("""
            select u from User u where :q = '' or lower(u.email) like :q or lower(u.firstName) like :q
            or lower(u.lastName) like :q or lower(u.handle) like :q""")
    org.springframework.data.domain.Page<User> search(String q, org.springframework.data.domain.Pageable pageable);

    long countByCreatedAtAfter(java.time.Instant since);

    java.util.List<User> findTop3ByHandleContainingIgnoreCaseOrFirstNameContainingIgnoreCase(String handle, String firstName);
}
