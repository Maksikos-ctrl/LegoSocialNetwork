package com.lego.store.auth;

import com.lego.store.user.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "{validation.firstName}") @Size(max = 60) String firstName,
            @Size(max = 60) String lastName,
            @NotBlank(message = "{validation.email}") @Email(message = "{validation.emailInvalid}") String email,
            @NotBlank @Size(min = 8, max = 100, message = "{validation.password}") String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserView(Long id, String email, String firstName, String lastName, String role,
                           String handle, String bio, String avatarColor, String lang, int points) {
        public static UserView of(User u) {
            return new UserView(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getRole().name(),
                    u.getHandle(), u.getBio(), u.getAvatarColor(), u.langOrDefault(), u.getPoints());
        }
    }

    public record AuthResponse(String token, UserView user) {}
}
