package com.lego.store.points;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

@Entity
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PointsEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User user;

    /** Positive when earned, negative when spent. */
    private int amount;

    @Enumerated(EnumType.STRING)
    private PointsReason reason;

    /** Order number or set name the entry refers to. */
    private String reference;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
