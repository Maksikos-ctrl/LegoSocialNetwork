package com.lego.store.order;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "customer_order")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String number;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderColumn(name = "position")
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    @Column(precision = 10, scale = 2) private BigDecimal subtotal;
    @Column(precision = 10, scale = 2) private BigDecimal discount;
    @Column(precision = 10, scale = 2) private BigDecimal shipping;
    @Column(precision = 10, scale = 2) private BigDecimal total;
    private String promoCode;

    private String fullName;
    private String phone;
    private String country;
    private String city;
    private String street;
    private String postalCode;
    private String deliveryMethod;
    private String paymentLast4;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;

    public void addItem(OrderItem item) {
        item.setOrder(this);
        items.add(item);
    }
}
