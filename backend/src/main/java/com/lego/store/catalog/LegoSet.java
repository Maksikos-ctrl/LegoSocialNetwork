package com.lego.store.catalog;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "lego_set", indexes = {
        @Index(name = "idx_set_theme", columnList = "theme_id"),
        @Index(name = "idx_set_price", columnList = "price")
})
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LegoSet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Official set number, e.g. 75313-1. */
    @Column(nullable = false, unique = true)
    private String setNumber;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Theme theme;

    private int releaseYear;
    private int pieces;
    private int minifigs;
    private int ageMin;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    /** Previous price when the set is on sale. */
    @Column(precision = 10, scale = 2)
    private BigDecimal oldPrice;

    private int stock;

    @Column(length = 1000)
    private String imageUrl;

    @Column(length = 4000)
    private String description;

    private boolean featured;
    private boolean exclusive;

    @Builder.Default
    private double rating = 0;

    @Builder.Default
    private int reviewCount = 0;

    @Builder.Default
    private int soldCount = 0;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;

    @Version
    private Long version;

    public boolean onSale() {
        return oldPrice != null && oldPrice.compareTo(price) > 0;
    }

    public int discountPercent() {
        if (!onSale()) return 0;
        return oldPrice.subtract(price).multiply(BigDecimal.valueOf(100))
                .divide(oldPrice, 0, java.math.RoundingMode.HALF_UP).intValue();
    }
}
