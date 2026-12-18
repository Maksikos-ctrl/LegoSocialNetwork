package com.lego.store.social;

import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

/** A set a collector owns: added automatically on purchase, or by hand. */
@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "set_id"}))
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CollectionItem {

    public enum Source { PURCHASE, MANUAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "set_id")
    private LegoSet set;

    @Enumerated(EnumType.STRING)
    private Source source;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
