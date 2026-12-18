package com.lego.store.social;

import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

/** A build photo shared with the community. */
@Entity
@Table(name = "build_post")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Post {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User author;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(foreignKey = @ForeignKey(ConstraintMode.NO_CONSTRAINT))
    private LegoSet set;

    @Column(length = 500)
    private String caption;

    /** File name inside the uploads directory. */
    @Column(nullable = false, length = 64)
    private String image;

    @Builder.Default
    private int likeCount = 0;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;
}
