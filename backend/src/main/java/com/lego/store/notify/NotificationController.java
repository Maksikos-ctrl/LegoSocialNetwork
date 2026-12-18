package com.lego.store.notify;

import com.lego.store.notify.NotificationService.Inbox;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications")
public class NotificationController {

    private final NotificationService service;
    private final RealtimeHub hub;

    @GetMapping
    public Inbox inbox(@RequestParam(defaultValue = "30") int limit, @AuthenticationPrincipal User user) {
        return service.inbox(user, limit);
    }

    @PostMapping("/read")
    public Inbox readAll(@AuthenticationPrincipal User user) {
        return service.readAll(user);
    }

    @Operation(summary = "Live stream of notifications and chat messages (server-sent events)",
            description = "Events: notification, message, read. Send the usual Authorization header (fetch-based SSE).")
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@AuthenticationPrincipal User user) {
        return hub.subscribe(user.getId());
    }
}
