package com.lego.store.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByHandleIgnoreCase(String handle);

    boolean existsByHandleIgnoreCase(String handle);

    java.util.List<User> findByHandleIsNull();

    java.util.List<User> findTop3ByHandleContainingIgnoreCaseOrFirstNameContainingIgnoreCase(String handle, String firstName);
}
