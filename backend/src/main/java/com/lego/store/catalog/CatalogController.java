package com.lego.store.catalog;

import com.lego.store.catalog.CatalogDtos.*;
import com.lego.store.catalog.CatalogService.SetQuery;
import com.lego.store.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Catalog")
public class CatalogController {

    private final CatalogService catalog;

    @GetMapping("/themes")
    public List<ThemeView> themes() {
        return catalog.themes();
    }

    @GetMapping("/sets")
    public PageResponse<SetCard> sets(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) List<String> theme,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer minPieces,
            @RequestParam(required = false) Integer maxPieces,
            @RequestParam(required = false) Integer age,
            @RequestParam(required = false) Boolean onSale,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(defaultValue = "popular") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return catalog.search(new SetQuery(q, theme, minPrice, maxPrice, minPieces, maxPieces,
                age, onSale, inStock, sort, page, size));
    }

    @GetMapping("/sets/featured")
    public List<SetCard> featured(@RequestParam(defaultValue = "8") int limit) {
        return catalog.featured(limit);
    }

    @GetMapping("/sets/facets")
    public FacetsView facets() {
        return catalog.facets();
    }

    /** Several sets by id, in the requested order: used by the compare page and the guest wishlist. */
    @GetMapping("/sets/by-ids")
    public List<SetCard> byIds(@RequestParam List<Long> ids) {
        return catalog.byIds(ids);
    }

    @GetMapping("/sets/{slug}")
    public SetDetails details(@PathVariable String slug) {
        return catalog.details(slug);
    }
}
