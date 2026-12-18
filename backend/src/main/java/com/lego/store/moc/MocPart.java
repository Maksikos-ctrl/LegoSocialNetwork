package com.lego.store.moc;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/** One line of a MOC's parts list: a part in a colour, how many, and what we sell it for. */
@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MocPart {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Moc moc;

    @Column(nullable = false, length = 20)
    private String partNumber;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, length = 40)
    private String color;

    @Column(nullable = false, length = 7)
    private String colorHex;

    private int quantity;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal unitPrice;
}
