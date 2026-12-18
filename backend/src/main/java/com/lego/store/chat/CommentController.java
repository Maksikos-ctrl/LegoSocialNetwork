package com.lego.store.chat;

import com.lego.store.chat.CommentService.*;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/comments")
@RequiredArgsConstructor
@Tag(name = "Comments")
public class CommentController {

    private final CommentService comments;

    /** type: post, moc or listing. */
    @GetMapping("/{type}/{id}")
    public List<CommentView> list(@PathVariable String type, @PathVariable Long id, @AuthenticationPrincipal User viewer) {
        return comments.list(type, id, viewer);
    }

    @PostMapping("/{type}/{id}")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentView add(@PathVariable String type, @PathVariable Long id, @Valid @RequestBody CommentRequest req,
                           @AuthenticationPrincipal User me) {
        return comments.add(type, id, req.text(), me);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal User me) {
        comments.delete(id, me);
    }
}
