package com.lego.store.user;

import com.lego.store.catalog.Slugs;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/** Generates unique collector handles such as "anna-builder" or "anna-4821". */
@Component
@RequiredArgsConstructor
public class Handles {

    private static final SecureRandom RANDOM = new SecureRandom();
    static final String[] COLORS = {"#ffd500", "#e3000b", "#0057a8", "#00852b", "#f97316", "#a855f7", "#ec4899", "#14b8a6"};

    private final UserRepository users;

    public String generate(String firstName, String email) {
        String base = Slugs.of(firstName == null || firstName.isBlank() ? email.split("@")[0] : firstName);
        if (base.length() > 24) base = base.substring(0, 24);
        if (!users.existsByHandleIgnoreCase(base) && base.length() >= 3) return base;
        for (int i = 0; i < 20; i++) {
            String candidate = base + "-" + (1000 + RANDOM.nextInt(9000));
            if (!users.existsByHandleIgnoreCase(candidate)) return candidate;
        }
        return base + "-" + System.currentTimeMillis();
    }

    public static String randomColor() {
        return COLORS[RANDOM.nextInt(COLORS.length)];
    }
}
