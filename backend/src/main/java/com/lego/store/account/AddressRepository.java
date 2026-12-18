package com.lego.store.account;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AddressRepository extends JpaRepository<Address, Long> {
    List<Address> findByUserIdOrderByPreferredDescIdDesc(Long userId);

    Optional<Address> findByIdAndUserId(Long id, Long userId);

    boolean existsByUserIdAndStreetIgnoreCaseAndPostalCode(Long userId, String street, String postalCode);
}
