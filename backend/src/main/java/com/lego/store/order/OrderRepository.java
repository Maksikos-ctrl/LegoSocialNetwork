package com.lego.store.order;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {

    @EntityGraph(attributePaths = "items")
    List<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    @EntityGraph(attributePaths = "items")
    Optional<CustomerOrder> findByNumberAndCustomerId(String number, Long customerId);

    @EntityGraph(attributePaths = "items")
    Optional<CustomerOrder> findByNumber(String number);

    List<CustomerOrder> findByStatusInAndStatusChangedAtBefore(Collection<OrderStatus> statuses, Instant before);

    long countByCustomerIdAndStatusNot(Long customerId, OrderStatus status);
}
