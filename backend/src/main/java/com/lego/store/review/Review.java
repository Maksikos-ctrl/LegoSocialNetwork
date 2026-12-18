package com.lego.store.review;

import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"set_id", "author_id"}))
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private LegoSet set;

    @ManyToOne(fetch = FetchType.LAZY)
    private User author;

    /** Display name, kept for seeded reviews that have no account. */
    private String authorName;

    private int rating;

    private String title;

    @Column(length = 2000)
    private String body;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
