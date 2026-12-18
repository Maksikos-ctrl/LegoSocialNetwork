package com.lego.store.chat;

import com.lego.store.chat.ChatService.*;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/chat")
@RequiredArgsConstructor
@Tag(name = "Chat")
public class ChatController {

    private final ChatService chat;

    @GetMapping("/conversations")
    public List<ConversationView> list(@AuthenticationPrincipal User me) {
        return chat.list(me);
    }

    @GetMapping("/unread")
    public Map<String, Long> unread(@AuthenticationPrincipal User me) {
        return Map.of("unread", chat.unread(me));
    }

    /** Opens (or starts) the conversation with a collector. */
    @PostMapping("/with/{handle}")
    public ChatThread open(@PathVariable String handle, @AuthenticationPrincipal User me) {
        return chat.open(handle, me);
    }

    @GetMapping("/conversations/{id}")
    public ChatThread thread(@PathVariable Long id, @RequestParam(required = false) Instant before, @AuthenticationPrincipal User me) {
        return chat.thread(id, before, me);
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageView send(@PathVariable Long id, @Valid @RequestBody SendRequest req, @AuthenticationPrincipal User me) {
        return chat.send(id, req.text(), me);
    }
}
