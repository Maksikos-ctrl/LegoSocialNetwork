package com.lego.store.market;

import com.lego.store.common.PageResponse;
import com.lego.store.market.MarketDtos.*;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/market")
@RequiredArgsConstructor
@Tag(name = "Marketplace")
public class MarketController {

    private final MarketService market;

    @GetMapping("/listings")
    public PageResponse<ListingView> search(@RequestParam(required = false) String q,
                                            @RequestParam(required = false) String set,
                                            @RequestParam(required = false) String theme,
                                            @RequestParam(required = false) String kind,
                                            @RequestParam(required = false) String condition,
                                            @RequestParam(required = false) String seller,
                                            @RequestParam(defaultValue = "newest") String sort,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "12") int size,
                                            @AuthenticationPrincipal User viewer) {
        return market.search(q, set, theme, kind, condition, seller, sort, page, size, viewer);
    }

    @GetMapping("/listings/{id}")
    public ListingView listing(@PathVariable Long id, @AuthenticationPrincipal User viewer) {
        return market.listing(id, viewer);
    }

    @GetMapping("/offers/{setId}")
    public SetOffers offers(@PathVariable Long setId) {
        return market.offersFor(setId);
    }

    @GetMapping("/sellers/{handle}")
    public SellerProfile seller(@PathVariable String handle, @AuthenticationPrincipal User viewer) {
        return market.seller(handle, viewer);
    }

    @GetMapping("/me")
    public MyMarket mine(@AuthenticationPrincipal User me) {
        return market.mine(me);
    }

    @PostMapping(value = "/listings", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ListingView create(@Valid @ModelAttribute ListingRequest req,
                              @RequestPart(value = "image", required = false) MultipartFile image,
                              @AuthenticationPrincipal User me) {
        return market.create(req, image, me);
    }

    @PatchMapping("/listings/{id}")
    public ListingView update(@PathVariable Long id, @Valid @RequestBody ListingUpdate req, @AuthenticationPrincipal User me) {
        return market.update(id, req, me);
    }

    @PostMapping("/listings/{id}/deals")
    @ResponseStatus(HttpStatus.CREATED)
    public DealView request(@PathVariable Long id, @Valid @RequestBody DealRequest req, @AuthenticationPrincipal User me) {
        return market.request(id, req, me);
    }

    @PostMapping("/deals/{id}/accept")
    public DealView accept(@PathVariable Long id, @AuthenticationPrincipal User me) {
        return market.accept(id, me);
    }

    @PostMapping("/deals/{id}/decline")
    public DealView decline(@PathVariable Long id, @AuthenticationPrincipal User me) {
        return market.decline(id, me);
    }

    @PostMapping("/deals/{id}/cancel")
    public DealView cancel(@PathVariable Long id, @AuthenticationPrincipal User me) {
        return market.cancel(id, me);
    }

    @PostMapping("/deals/{id}/complete")
    public DealView complete(@PathVariable Long id, @AuthenticationPrincipal User me) {
        return market.complete(id, me);
    }

    @PostMapping("/deals/{id}/review")
    public DealView review(@PathVariable Long id, @Valid @RequestBody ReviewRequest req, @AuthenticationPrincipal User me) {
        return market.review(id, req, me);
    }
}
