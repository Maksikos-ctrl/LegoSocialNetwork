package com.lego.store.user;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

@Entity
@Table(name = "app_user")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    private String firstName;
    private String lastName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Role role = Role.USER;

    /** Public collector handle, used in profile URLs (/u/{handle}). */
    @Column(unique = true, length = 40)
    private String handle;

    @Column(length = 300)
    private String bio;

    /** Avatar background colour (hex). */
    @Column(length = 9)
    private String avatarColor;

    /** Preferred language for emails: en, sk, cs, ru. */
    @Column(length = 5)
    private String lang;

    /** Loyalty points balance. */
    @Column(columnDefinition = "integer default 0 not null")
    private int points;

    /** Blocked by an admin: cannot sign in, existing tokens stop working. */
    @Column(columnDefinition = "boolean default false not null")
    private boolean blocked;

    @CreatedDate
    @Column(updatable = false)
    private Instant createdAt;

    public String langOrDefault() {
        return lang == null ? "en" : lang;
    }

    public String fullName() {
        return (firstName + " " + (lastName == null ? "" : lastName)).trim();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public boolean isEnabled() {
        return !blocked;
    }

    @Override
    public String getUsername() {
        return email;
    }
}
