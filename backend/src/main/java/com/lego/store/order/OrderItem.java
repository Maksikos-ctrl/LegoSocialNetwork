package com.lego.store.order;

import com.lego.store.catalog.LegoSet;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private CustomerOrder order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(foreignKey = @ForeignKey(ConstraintMode.NO_CONSTRAINT))
    private LegoSet set;

    // Snapshot of the set at purchase time
    private String setNumber;
    private String slug;
    private String name;
    @Column(length = 1000)
    private String imageUrl;
    @Column(precision = 10, scale = 2)
    private BigDecimal unitPrice;
    private int quantity;
}
