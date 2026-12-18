package com.lego.store.catalog;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.catalog.CatalogDtos.SetUpsertRequest;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Year;

@RestController
@RequestMapping("/admin/sets")
@RequiredArgsConstructor
@Tag(name = "Admin: catalog")
public class AdminCatalogController {

    private final LegoSetRepository sets;
    private final ThemeRepository themes;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SetCard create(@Valid @RequestBody SetUpsertRequest req) {
        if (sets.existsBySetNumber(req.setNumber())) {
            throw new BusinessException("Set " + req.setNumber() + " is already in the catalog");
        }
        var set = new LegoSet();
        apply(set, req);
        set.setSlug(Slugs.of(req.name(), req.setNumber()));
        return SetCard.of(sets.save(set), Year.now().getValue());
    }

    @PutMapping("/{id}")
    @Transactional
    public SetCard update(@PathVariable Long id, @Valid @RequestBody SetUpsertRequest req) {
        var set = sets.findById(id).orElseThrow(() -> new NotFoundException("Set not found"));
        apply(set, req);
        return SetCard.of(set, Year.now().getValue());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        sets.deleteById(id);
    }

    private void apply(LegoSet set, SetUpsertRequest req) {
        var theme = themes.findBySlug(req.themeSlug()).orElseThrow(() -> new NotFoundException("Theme not found"));
        set.setSetNumber(req.setNumber());
        set.setName(req.name());
        set.setTheme(theme);
        set.setReleaseYear(req.releaseYear());
        set.setPieces(req.pieces());
        set.setMinifigs(req.minifigs());
        set.setAgeMin(req.ageMin());
        set.setPrice(req.price());
        set.setOldPrice(req.oldPrice());
        set.setStock(req.stock());
        set.setImageUrl(req.imageUrl());
        set.setDescription(req.description());
        set.setFeatured(req.featured());
        set.setExclusive(req.exclusive());
    }
}
