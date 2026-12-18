package com.lego.store.catalog;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Theme {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String name;

    @Column(length = 500)
    private String tagline;

    /** Accent colour used by the frontend (hex). */
    private String color;

    /** Optional Rebrickable theme id, used by the importer. */
    private Integer rebrickableId;
}
