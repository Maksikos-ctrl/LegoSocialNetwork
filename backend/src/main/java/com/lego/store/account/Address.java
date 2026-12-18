package com.lego.store.account;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Address {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private User user;

    private String label;
    private String fullName;
    private String phone;
    private String country;
    private String city;
    private String street;
    private String postalCode;
    private boolean preferred;
}
