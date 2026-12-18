package com.lego.store.chat;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

/** A comment under a build photo, a MOC or a marketplace listing. */
@Entity
@Table(name = "comment", indexes = @Index(name = "idx_comment_target", columnList = "targetType, targetId"))
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Comment {

    public enum Target { POST, MOC, LISTING }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private Target targetType;

    @Column(nullable = false)
    private Long targetId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User author;

    @Column(nullable = false, length = 1000)
    private String text;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
