package com.lego.store.moc;

import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** "My Own Creation": a model a collector designed, with its parts list and building steps. */
@Entity
@Table(name = "moc")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Moc {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, length = 140)
    private String slug;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User author;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 4000)
    private String description;

    /** Uploaded photo (file name in the uploads directory); without one the site draws a mosaic of the parts. */
    @Column(length = 64)
    private String image;

    /** Set whose parts it can be built from, when it is an alternate build. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(foreignKey = @ForeignKey(ConstraintMode.NO_CONSTRAINT))
    private LegoSet baseSet;

    @Column(length = 12)
    private String difficulty;

    @ElementCollection
    @CollectionTable(name = "moc_step", joinColumns = @JoinColumn(name = "moc_id"))
    @OrderColumn(name = "position")
    @Column(name = "text", length = 1000)
    @Builder.Default
    private List<String> steps = new ArrayList<>();

    @OneToMany(mappedBy = "moc", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderColumn(name = "position")
    @Builder.Default
    private List<MocPart> parts = new ArrayList<>();

    private int pieces;

    @Builder.Default
    private int likeCount = 0;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;

    public void addPart(MocPart part) {
        part.setMoc(this);
        parts.add(part);
    }
}
