package com.lego.store.catalog;

import jakarta.persistence.*;
import lombok.*;

import java.util.HashMap;
import java.util.Map;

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

    /** Tagline translations keyed by language code (sk, cs, ru). English lives in {@link #tagline}. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "theme_tagline_i18n", joinColumns = @JoinColumn(name = "theme_id"))
    @MapKeyColumn(name = "lang", length = 5)
    @Column(name = "tagline", length = 500)
    @Builder.Default
    private Map<String, String> taglineI18n = new HashMap<>();

    /** Optional Rebrickable theme id, used by the importer. */
    private Integer rebrickableId;
}
