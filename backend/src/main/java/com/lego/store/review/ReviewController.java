package com.lego.store.review;

import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.common.PageResponse;
import com.lego.store.config.AppProperties;
import com.lego.store.points.PointsReason;
import com.lego.store.points.PointsService;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/sets/{slug}/reviews")
@RequiredArgsConstructor
@Tag(name = "Reviews")
public class ReviewController {

    private final ReviewRepository reviews;
    private final LegoSetRepository sets;
    private final PointsService points;
    private final AppProperties props;

    public record ReviewView(Long id, String author, int rating, String title, String body, Instant createdAt) {
        static ReviewView of(Review r) {
            String name = r.getAuthor() != null ? r.getAuthor().getFirstName() : r.getAuthorName();
            return new ReviewView(r.getId(), name, r.getRating(), r.getTitle(), r.getBody(), r.getCreatedAt());
        }
    }

    public record ReviewRequest(
            @Min(1) @Max(5) int rating,
            @NotBlank(message = "{validation.reviewTitle}") @Size(max = 120) String title,
            @NotBlank(message = "{validation.reviewBody}") @Size(max = 2000) String body
    ) {}

    @GetMapping
    @Transactional(readOnly = true)
    public PageResponse<ReviewView> list(@PathVariable String slug,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "6") int size) {
        var set = sets.findBySlug(slug).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        return PageResponse.of(
                reviews.findBySetIdOrderByCreatedAtDesc(set.getId(), PageRequest.of(page, Math.clamp(size, 1, 30))),
                ReviewView::of);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ReviewView create(@PathVariable String slug,
                             @Valid @RequestBody ReviewRequest req,
                             @AuthenticationPrincipal User user) {
        var set = sets.findBySlug(slug).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        if (reviews.existsBySetIdAndAuthorId(set.getId(), user.getId())) {
            throw new BusinessException("error.alreadyReviewed");
        }
        var review = reviews.save(Review.builder()
                .set(set).author(user).authorName(user.getFirstName())
                .rating(req.rating()).title(req.title().trim()).body(req.body().trim())
                .build());
        reviews.flush();
        set.setRating(Math.round(reviews.averageFor(set.getId()) * 10.0) / 10.0);
        set.setReviewCount((int) reviews.countBySetId(set.getId()));
        points.add(user, props.loyalty().reviewBonus(), PointsReason.REVIEW, set.getName());
        return ReviewView.of(review);
    }
}
