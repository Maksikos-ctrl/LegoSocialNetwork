package com.lego.store.wishlist;

import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "set_id"}))
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WishlistItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "set_id")
    private LegoSet set;

    /** Price when the set was saved, so the UI can show "€20 cheaper since you saved it". */
    @Column(precision = 10, scale = 2)
    private BigDecimal priceWhenAdded;

    @Builder.Default
    private boolean notifyPrice = true;

    @Builder.Default
    private boolean notifyStock = true;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
