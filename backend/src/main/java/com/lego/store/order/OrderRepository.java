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

    @EntityGraph(attributePaths = {"items", "customer"})
    List<CustomerOrder> findByCreatedAtAfter(Instant since);

    @EntityGraph(attributePaths = {"items", "customer"})
    @org.springframework.data.jpa.repository.Query("""
            select o from CustomerOrder o where o.status in :statuses
            and (:q = '' or lower(o.number) like :q or lower(o.customer.email) like :q or lower(o.fullName) like :q)""")
    org.springframework.data.domain.Page<CustomerOrder> adminSearch(Collection<OrderStatus> statuses, String q,
                                                                   org.springframework.data.domain.Pageable pageable);

    @org.springframework.data.jpa.repository.Query("""
            select o.customer.id, count(o), coalesce(sum(o.total), 0) from CustomerOrder o
            where o.customer.id in :ids and o.status in :statuses group by o.customer.id""")
    List<Object[]> spentBy(Collection<Long> ids, Collection<OrderStatus> statuses);
}
