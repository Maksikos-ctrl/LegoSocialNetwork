package com.lego.store.catalog;

import com.lego.store.catalog.CatalogDtos.*;
import com.lego.store.common.NotFoundException;
import com.lego.store.common.PageResponse;
import com.lego.store.config.LocaleConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Year;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogService {

    private final LegoSetRepository sets;
    private final ThemeRepository themes;

    public record SetQuery(
            String q, List<String> themes,
            BigDecimal minPrice, BigDecimal maxPrice,
            Integer minPieces, Integer maxPieces,
            Integer age, Boolean onSale, Boolean inStock,
            String sort, int page, int size
    ) {}

    public List<ThemeView> themes() {
        return themes.findAllWithSetCount().stream()
                .map(row -> ThemeView.of((Theme) row[0], (Long) row[1]))
                .toList();
    }

    public PageResponse<SetCard> search(SetQuery query) {
        Specification<LegoSet> spec = Stream.of(
                        SetSpecs.search(query.q()),
                        SetSpecs.themes(query.themes()),
                        SetSpecs.priceBetween(query.minPrice(), query.maxPrice()),
                        SetSpecs.piecesBetween(query.minPieces(), query.maxPieces()),
                        SetSpecs.maxAge(query.age()),
                        SetSpecs.onSale(query.onSale()),
                        SetSpecs.inStock(query.inStock()))
                .filter(Objects::nonNull)
                .reduce(Specification.unrestricted(), Specification::and);

        int size = Math.clamp(query.size(), 1, 60);
        var pageable = PageRequest.of(Math.max(query.page(), 0), size, sortOf(query.sort()));
        int year = Year.now().getValue();
        var page = sets.findAll(spec, pageable);
        return PageResponse.of(page, s -> SetCard.of(s, year));
    }

    public SetDetails details(String slug) {
        var set = sets.findBySlug(slug).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        int year = Year.now().getValue();
        var related = sets.findByThemeIdAndIdNotOrderByRatingDesc(set.getTheme().getId(), set.getId(), PageRequest.of(0, 8))
                .stream().map(s -> SetCard.of(s, year)).toList();
        return new SetDetails(SetCard.of(set, year),
                LocaleConfig.localized(set.getDescription(), set.getDescriptionI18n()), related);
    }

    public List<SetCard> featured(int limit) {
        int year = Year.now().getValue();
        return sets.findByFeaturedTrueOrderBySoldCountDesc(PageRequest.of(0, Math.clamp(limit, 1, 24)))
                .stream().map(s -> SetCard.of(s, year)).toList();
    }

    public List<SetCard> byIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return List.of();
        int year = Year.now().getValue();
        var limited = ids.stream().distinct().limit(60).toList();
        var found = sets.findByIdIn(limited).stream()
                .collect(java.util.stream.Collectors.toMap(LegoSet::getId, s -> SetCard.of(s, year)));
        return limited.stream().map(found::get).filter(Objects::nonNull).toList();
    }

    public FacetsView facets() {
        return new FacetsView(
                Objects.requireNonNullElse(sets.minPrice(), BigDecimal.ZERO),
                Objects.requireNonNullElse(sets.maxPrice(), BigDecimal.ZERO),
                Objects.requireNonNullElse(sets.maxPieces(), 0),
                themes());
    }

    private static Sort sortOf(String sort) {
        return switch (sort == null ? "" : sort) {
            case "price-asc" -> Sort.by("price").ascending();
            case "price-desc" -> Sort.by("price").descending();
            case "newest" -> Sort.by("releaseYear").descending().and(Sort.by("id").descending());
            case "rating" -> Sort.by("rating").descending().and(Sort.by("reviewCount").descending());
            case "pieces" -> Sort.by("pieces").descending();
            case "name" -> Sort.by("name").ascending();
            default -> Sort.by("soldCount").descending().and(Sort.by("id"));
        };
    }
}
