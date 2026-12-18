package com.lego.store.importer;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/admin/import")
@RequiredArgsConstructor
@Tag(name = "Admin: import")
public class AdminImportController {

    private final RebrickableImporter importer;

    @PostMapping("/rebrickable/{themeId}")
    public Map<String, Integer> importTheme(@PathVariable int themeId, @RequestParam(defaultValue = "20") int limit) {
        return Map.of("created", importer.importTheme(themeId, limit));
    }
}
