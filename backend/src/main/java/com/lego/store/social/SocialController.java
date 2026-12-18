package com.lego.store.social;

import com.lego.store.common.PageResponse;
import com.lego.store.social.SocialDtos.*;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Community")
public class SocialController {

    private final SocialService social;
    private final ImageStorage images;

    @GetMapping("/collectors/top")
    public List<TopCollector> top(@RequestParam(defaultValue = "8") int limit) {
        return social.top(limit);
    }

    @GetMapping("/collectors/{handle}")
    public CollectorProfile profile(@PathVariable String handle, @AuthenticationPrincipal User viewer) {
        return social.profile(handle, viewer);
    }

    @GetMapping("/collectors/{handle}/collection")
    public CollectionView collection(@PathVariable String handle) {
        return social.collectionOf(handle);
    }

    @PostMapping("/collectors/{handle}/follow")
    public FollowResult follow(@PathVariable String handle, @AuthenticationPrincipal User viewer) {
        return social.follow(handle, viewer, true);
    }

    @DeleteMapping("/collectors/{handle}/follow")
    public FollowResult unfollow(@PathVariable String handle, @AuthenticationPrincipal User viewer) {
        return social.follow(handle, viewer, false);
    }

    @GetMapping("/community/feed")
    public PageResponse<PostView> feed(@RequestParam(defaultValue = "all") String scope,
                                       @RequestParam(required = false) String set,
                                       @RequestParam(required = false) String author,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "12") int size,
                                       @AuthenticationPrincipal User viewer) {
        return social.feed(scope, set, author, page, size, viewer);
    }

    @PostMapping(value = "/posts", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PostView create(@RequestPart("image") MultipartFile image,
                           @RequestParam(required = false) String caption,
                           @RequestParam(required = false) Long setId,
                           @AuthenticationPrincipal User user) {
        return social.create(image, caption, setId, user);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        social.delete(id, user);
    }

    @PostMapping("/posts/{id}/like")
    public LikeResult like(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return social.like(id, user, true);
    }

    @DeleteMapping("/posts/{id}/like")
    public LikeResult unlike(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return social.like(id, user, false);
    }

    @GetMapping("/me/collection")
    public List<Long> myCollection(@AuthenticationPrincipal User user) {
        return social.myCollectionIds(user);
    }

    @PutMapping("/me/collection/{setId}")
    public List<Long> own(@PathVariable Long setId, @AuthenticationPrincipal User user) {
        return social.setOwned(setId, user, true);
    }

    @DeleteMapping("/me/collection/{setId}")
    public List<Long> disown(@PathVariable Long setId, @AuthenticationPrincipal User user) {
        return social.setOwned(setId, user, false);
    }

    @GetMapping("/files/{name}")
    public ResponseEntity<org.springframework.core.io.Resource> file(@PathVariable String name) {
        return images.load(name)
                .map(r -> ResponseEntity.ok()
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                        .header("X-Content-Type-Options", "nosniff")
                        .contentType(MediaType.parseMediaType(ImageStorage.contentType(name)))
                        .body(r))
                .orElse(ResponseEntity.notFound().build());
    }
}
