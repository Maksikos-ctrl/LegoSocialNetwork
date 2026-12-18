package com.lego.store.market;

import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.Instant;

/** A collector's set offered to other collectors: for sale, for trade, or both. */
@Entity
@Table(name = "market_listing", indexes = @Index(name = "idx_listing_status", columnList = "status, createdAt"))
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Listing {

    public enum Condition { SEALED, COMPLETE, INCOMPLETE }

    public enum Kind { SALE, TRADE, SALE_OR_TRADE }

    public enum Status { ACTIVE, RESERVED, SOLD, WITHDRAWN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(foreignKey = @ForeignKey(ConstraintMode.NO_CONSTRAINT))
    private LegoSet set;

    @Enumerated(EnumType.STRING)
    @Column(name = "set_condition", nullable = false, length = 12)
    private Condition condition;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 14)
    private Kind kind;

    /** Asking price; null for trade-only listings. */
    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    /** What the seller would like in exchange. */
    @Column(length = 200)
    private String wants;

    @Column(length = 1000)
    private String description;

    @Column(length = 80)
    private String location;

    /** Own photo of the set; the catalog picture is shown otherwise. */
    @Column(length = 64)
    private String image;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    @Builder.Default
    private Status status = Status.ACTIVE;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
