package com.lego.store.search;

import com.lego.store.catalog.CatalogDtos.ThemeRef;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.catalog.ThemeRepository;
import com.lego.store.social.SocialDtos.CollectorRef;
import com.lego.store.user.UserRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

/** Instant search for the navbar: sets (by name, theme or set number), themes and collectors. */
@RestController
@RequiredArgsConstructor
@Tag(name = "Search")
public class SearchController {

    private final LegoSetRepository sets;
    private final ThemeRepository themes;
    private final UserRepository users;

    public record SetHit(Long id, String slug, String setNumber, String name, String imageUrl, BigDecimal price,
                         BigDecimal oldPrice, ThemeRef theme) {}

    public record Suggestions(String query, List<SetHit> sets, List<ThemeRef> themes, List<CollectorRef> collectors) {}

    @GetMapping("/search/suggest")
    @Transactional(readOnly = true)
    public Suggestions suggest(@RequestParam(defaultValue = "") String q) {
        String query = q.trim();
        if (query.length() < 2) return new Suggestions(query, List.of(), List.of(), List.of());
        String lower = query.toLowerCase(Locale.ROOT).replace("%", "").replace("_", "");
        var setHits = sets.suggest("%" + lower + "%", lower + "%", PageRequest.of(0, 6)).stream()
                .map(s -> new SetHit(s.getId(), s.getSlug(), s.getSetNumber(), s.getName(), s.getImageUrl(),
                        s.getPrice(), s.onSale() ? s.getOldPrice() : null, ThemeRef.of(s.getTheme())))
                .toList();
        var themeHits = themes.findAll().stream()
                .filter(t -> t.getName().toLowerCase(Locale.ROOT).contains(lower))
                .limit(3).map(ThemeRef::of).toList();
        var people = users.findTop3ByHandleContainingIgnoreCaseOrFirstNameContainingIgnoreCase(lower, lower).stream()
                .filter(u -> u.getHandle() != null)
                .map(CollectorRef::of).toList();
        return new Suggestions(query, setHits, themeHits, people);
    }
}
