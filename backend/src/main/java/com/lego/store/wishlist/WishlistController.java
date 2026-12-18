package com.lego.store.wishlist;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.common.NotFoundException;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.Year;
import java.util.List;

/** Server-side wishlist with price-drop and back-in-stock email alerts. */
@RestController
@RequestMapping("/me/wishlist")
@RequiredArgsConstructor
@Validated
@Tag(name = "Wishlist")
public class WishlistController {

    private final WishlistRepository wishlist;
    private final LegoSetRepository sets;

    public record WishlistEntry(SetCard set, BigDecimal priceWhenAdded, boolean notifyPrice, boolean notifyStock,
                                Instant addedAt) {
        static WishlistEntry of(WishlistItem i) {
            return new WishlistEntry(SetCard.of(i.getSet(), Year.now().getValue()), i.getPriceWhenAdded(),
                    i.isNotifyPrice(), i.isNotifyStock(), i.getCreatedAt());
        }
    }

    public record AlertSettings(Boolean notifyPrice, Boolean notifyStock) {}

    public record MergeRequest(@NotNull @Size(max = 200) List<Long> setIds) {}

    @GetMapping
    @Transactional(readOnly = true)
    public List<WishlistEntry> list(@AuthenticationPrincipal User user) {
        return wishlist.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(WishlistEntry::of).toList();
    }

    /** Adds a set (or updates its alert settings when it is already saved). */
    @PutMapping("/{setId}")
    @Transactional
    public List<WishlistEntry> put(@PathVariable Long setId, @RequestBody(required = false) AlertSettings settings,
                                   @AuthenticationPrincipal User user) {
        var item = wishlist.findByUserIdAndSetId(user.getId(), setId).orElseGet(() -> {
            var set = sets.findById(setId).orElseThrow(() -> new NotFoundException("error.setNotFound"));
            return wishlist.save(WishlistItem.builder().user(user).set(set).priceWhenAdded(set.getPrice()).build());
        });
        if (settings != null) {
            if (settings.notifyPrice() != null) item.setNotifyPrice(settings.notifyPrice());
            if (settings.notifyStock() != null) item.setNotifyStock(settings.notifyStock());
        }
        wishlist.flush();
        return list(user);
    }

    @DeleteMapping("/{setId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remove(@PathVariable Long setId, @AuthenticationPrincipal User user) {
        wishlist.findByUserIdAndSetId(user.getId(), setId).ifPresent(wishlist::delete);
    }

    /** Merges the wishlist a guest built in the browser into their account after login. */
    @PostMapping("/merge")
    @Transactional
    public List<WishlistEntry> merge(@RequestBody MergeRequest req, @AuthenticationPrincipal User user) {
        for (var set : sets.findAllById(req.setIds())) {
            if (wishlist.findByUserIdAndSetId(user.getId(), set.getId()).isEmpty()) {
                wishlist.save(WishlistItem.builder().user(user).set(set).priceWhenAdded(set.getPrice()).build());
            }
        }
        wishlist.flush();
        return list(user);
    }
}
