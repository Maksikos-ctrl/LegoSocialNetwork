package com.lego.store.moc;

import com.lego.store.common.PageResponse;
import com.lego.store.moc.MocDtos.*;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "MOC builder")
public class MocController {

    private final MocService service;

    @GetMapping("/mocs")
    public PageResponse<MocCard> list(@RequestParam(required = false) String q,
                                      @RequestParam(required = false) String author,
                                      @RequestParam(defaultValue = "newest") String sort,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "12") int size,
                                      @AuthenticationPrincipal User viewer) {
        return service.list(q, author, sort, page, size, viewer);
    }

    @GetMapping("/mocs/{slug}")
    public MocDetails details(@PathVariable String slug, @AuthenticationPrincipal User viewer) {
        return service.details(slug, viewer);
    }

    @GetMapping("/sets/{id}/mocs")
    public List<MocCard> forSet(@PathVariable Long id) {
        return service.forSet(id);
    }

    @GetMapping("/mocs/colors")
    public Map<String, String> colors() {
        return PartsCatalog.colors();
    }

    @PostMapping("/mocs/parts/preview")
    public ParsedParts preview(@RequestBody Map<String, String> body) {
        return service.preview(body.get("parts"));
    }

    @PostMapping(value = "/mocs", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MocDetails create(@RequestPart(value = "image", required = false) MultipartFile image,
                             @RequestParam String title,
                             @RequestParam(required = false) String description,
                             @RequestParam(required = false) Long baseSetId,
                             @RequestParam(required = false) String difficulty,
                             @RequestParam(required = false) String steps,
                             @RequestParam String parts,
                             @AuthenticationPrincipal User user) {
        return service.create(new MocService.CreateMoc(title, description, baseSetId, difficulty, steps(steps), parts), image, user);
    }

    /** Steps arrive as a JSON array of strings (a step may contain commas). */
    private static List<String> steps(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return List.of(STEPS.readValue(json, String[].class));
        } catch (RuntimeException e) {
            throw new com.lego.store.common.BusinessException("validation.mocSteps");
        }
    }

    private static final tools.jackson.databind.json.JsonMapper STEPS = tools.jackson.databind.json.JsonMapper.builder().build();

    @DeleteMapping("/mocs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        service.delete(id, user);
    }

    @PostMapping("/mocs/{id}/like")
    public LikeResult like(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return service.like(id, user, true);
    }

    @DeleteMapping("/mocs/{id}/like")
    public LikeResult unlike(@PathVariable Long id, @AuthenticationPrincipal User user) {
        return service.like(id, user, false);
    }
}
