package com.lego.store.config;

import com.lego.store.catalog.*;
import com.lego.store.user.Role;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import com.lego.store.user.Handles;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Fills an empty database with the demo catalog and an admin account. */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class DataSeeder implements ApplicationRunner {

    private final ThemeRepository themes;
    private final LegoSetRepository sets;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AppProperties props;
    private final Handles handles;

    record SeedTheme(String slug, String name, String tagline, String color, Map<String, String> taglineI18n) {}

    record SeedSet(String setNumber, String name, String theme, int releaseYear, int pieces, int minifigs, int ageMin,
                   BigDecimal price, BigDecimal salePrice, int stock, boolean featured, boolean exclusive,
                   String description, String imageUrl, Map<String, String> descriptionI18n) {}

    record Seed(List<SeedTheme> themes, List<SeedSet> sets) {}

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        seedAdmin();
        backfillHandles();
        Seed seed;
        try (var in = new ClassPathResource("data/catalog.json").getInputStream()) {
            seed = JsonMapper.builder().build().readValue(in, Seed.class);
        }
        if (sets.count() > 0) {
            backfillTranslations(seed);
            return;
        }
        var bySlug = new HashMap<String, Theme>();
        for (var t : seed.themes()) {
            var theme = themes.findBySlug(t.slug()).orElseGet(() -> themes.save(Theme.builder()
                    .slug(t.slug()).name(t.name()).tagline(t.tagline()).color(t.color())
                    .taglineI18n(new HashMap<>(orEmpty(t.taglineI18n()))).build()));
            bySlug.put(t.slug(), theme);
        }
        int i = 0;
        for (var s : seed.sets()) {
            i++;
            sets.save(LegoSet.builder()
                    .setNumber(s.setNumber())
                    .slug(Slugs.of(s.name(), s.setNumber().replace("-1", "")))
                    .name(s.name())
                    .theme(bySlug.get(s.theme()))
                    .releaseYear(s.releaseYear())
                    .pieces(s.pieces())
                    .minifigs(s.minifigs())
                    .ageMin(s.ageMin())
                    .price(s.salePrice() != null ? s.salePrice() : s.price())
                    .oldPrice(s.salePrice() != null ? s.price() : null)
                    .stock(s.stock())
                    .featured(s.featured())
                    .exclusive(s.exclusive())
                    .description(s.description())
                    .descriptionI18n(new HashMap<>(orEmpty(s.descriptionI18n())))
                    .imageUrl(s.imageUrl())
                    // a deterministic "popularity" so the default sort looks sensible
                    .soldCount((s.featured() ? 500 : 100) + (s.pieces() % 97) * 3 + i)
                    .build());
        }
        log.info("Seeded {} themes and {} LEGO sets", seed.themes().size(), seed.sets().size());
    }

    /** Adds translations to a database seeded by an older version. Never overwrites existing ones. */
    private void backfillTranslations(Seed seed) {
        for (var t : seed.themes()) {
            themes.findBySlug(t.slug()).ifPresent(theme -> orEmpty(t.taglineI18n()).forEach(theme.getTaglineI18n()::putIfAbsent));
        }
        for (var s : seed.sets()) {
            sets.findBySetNumber(s.setNumber()).ifPresent(set -> orEmpty(s.descriptionI18n()).forEach(set.getDescriptionI18n()::putIfAbsent));
        }
    }

    private static Map<String, String> orEmpty(Map<String, String> map) {
        return map == null ? Map.of() : map;
    }

    /** Accounts created before collector profiles existed get a handle and avatar colour. */
    private void backfillHandles() {
        for (var user : users.findByHandleIsNull()) {
            user.setHandle(handles.generate(user.getFirstName(), user.getEmail()));
            if (user.getAvatarColor() == null) user.setAvatarColor(Handles.randomColor());
            users.saveAndFlush(user);
        }
    }

    private void seedAdmin() {
        var admin = props.admin();
        if (admin == null || admin.email() == null || users.existsByEmailIgnoreCase(admin.email())) return;
        users.save(User.builder()
                .email(admin.email())
                .password(encoder.encode(admin.password()))
                .firstName("Admin")
                .handle(handles.generate("brickhouse", admin.email()))
                .avatarColor("#e3000b")
                .role(Role.ADMIN)
                .build());
        log.info("Created admin account {}", admin.email());
    }
}
