package com.lego.store.notify;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

/** Something that happened to a user: a new follower, a comment, a marketplace deal... */
@Entity
@Table(name = "notification", indexes = @Index(name = "idx_notification_recipient", columnList = "recipient_id, createdAt"))
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User recipient;

    @ManyToOne(fetch = FetchType.LAZY)
    private User actor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type;

    /** What it is about, e.g. a post caption or set name; shown in the message. */
    @Column(length = 200)
    private String subject;

    /** Site path to open, e.g. /mocs/castle-12. */
    @Column(length = 300)
    private String link;

    @Column(name = "is_read")
    private boolean read;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
