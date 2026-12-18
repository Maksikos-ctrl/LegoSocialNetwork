package com.lego.store.market;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * A buyer's request for a listing and how it went: requested, accepted (the listing is reserved),
 * completed when the buyer confirms they received the set, after which they can rate the seller.
 */
@Entity
@Table(name = "market_deal")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Deal {

    public enum Type { BUY, TRADE }

    public enum Status { REQUESTED, ACCEPTED, DECLINED, COMPLETED, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Listing listing;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User buyer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User seller;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 6)
    private Type type;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    /** Buyer's note: a trade offer, a question about delivery... */
    @Column(length = 500)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status;

    /** 1-5 stars the buyer gave the seller after the deal. */
    private Integer rating;

    @Column(length = 500)
    private String review;

    private Instant reviewedAt;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;

    private Instant updatedAt;
}
