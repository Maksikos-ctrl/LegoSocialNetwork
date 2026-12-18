package com.lego.store.ai;

import com.lego.store.ai.GiftDtos.*;
import com.lego.store.common.BusinessException;
import com.lego.store.config.AppProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/ai")
@Tag(name = "Gift helper")
public class GiftController {

    private final GiftAdvisor advisor;
    private final int perMinute;
    /** Requests per visitor in the current minute: keeps API costs in check. */
    private final Map<String, int[]> window = new ConcurrentHashMap<>();
    private volatile long minute;

    public GiftController(GiftAdvisor advisor, AppProperties props) {
        this.advisor = advisor;
        this.perMinute = props.ai() == null || props.ai().perMinute() <= 0 ? 6 : props.ai().perMinute();
    }

    @Operation(summary = "Suggest sets as a gift for an age, a budget and interests")
    @PostMapping("/gift")
    public GiftAnswer gift(@Valid @RequestBody GiftRequest req, HttpServletRequest http) {
        long now = System.currentTimeMillis() / 60_000;
        if (now != minute) {
            window.clear();
            minute = now;
        }
        var forwarded = http.getHeader("X-Forwarded-For");
        var who = forwarded != null && !forwarded.isBlank() ? forwarded.split(",")[0].strip() : http.getRemoteAddr();
        if (window.computeIfAbsent(who, k -> new int[1])[0]++ >= perMinute) {
            throw new BusinessException("error.tooManyRequests");
        }
        return advisor.advise(req);
    }

    @GetMapping("/status")
    public Map<String, Boolean> status() {
        return Map.of("ai", advisor.aiEnabled());
    }
}
