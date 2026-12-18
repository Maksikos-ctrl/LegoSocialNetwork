package com.lego.store.chat;

import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.market.ListingRepository;
import com.lego.store.moc.MocRepository;
import com.lego.store.notify.NotificationService;
import com.lego.store.notify.NotificationType;
import com.lego.store.social.PostRepository;
import com.lego.store.social.SocialDtos.CollectorRef;
import com.lego.store.user.Role;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CommentService {

    private final CommentRepository comments;
    private final PostRepository posts;
    private final MocRepository mocs;
    private final ListingRepository listings;
    private final UserRepository users;
    private final NotificationService notifications;

    public record CommentView(Long id, CollectorRef author, String text, boolean mine, Instant createdAt) {}

    public record CommentRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 1000) String text) {}

    /** Who owns the thing being commented on, what to call it and where it lives. */
    private record TargetInfo(Long ownerId, String subject, String link) {}

    @Transactional(readOnly = true)
    public List<CommentView> list(String type, Long id, User viewer) {
        var target = target(type);
        return comments.findTop200ByTargetTypeAndTargetIdOrderByCreatedAtAsc(target, id).stream()
                .map(c -> view(c, viewer)).toList();
    }

    @Transactional
    public CommentView add(String type, Long id, String text, User me) {
        var target = target(type);
        var info = info(target, id);
        var clean = text == null ? "" : text.strip();
        if (clean.isEmpty() || clean.length() > 1000) throw new BusinessException("validation.comment");
        var comment = comments.save(Comment.builder()
                .targetType(target).targetId(id).author(users.findById(me.getId()).orElseThrow()).text(clean).build());
        notifications.notify(info.ownerId(), me, NotificationType.COMMENT, info.subject(), info.link());
        return view(comment, me);
    }

    @Transactional
    public void delete(Long commentId, User me) {
        var c = comments.findById(commentId).orElseThrow(() -> new NotFoundException("error.commentNotFound"));
        if (!c.getAuthor().getId().equals(me.getId()) && me.getRole() != Role.ADMIN) {
            throw new NotFoundException("error.commentNotFound");
        }
        comments.delete(c);
    }

    private TargetInfo info(Comment.Target target, Long id) {
        return switch (target) {
            case POST -> posts.findById(id)
                    .map(p -> new TargetInfo(p.getAuthor().getId(), p.getCaption() == null ? null : p.getCaption(),
                            "/u/" + p.getAuthor().getHandle() + "?post=" + p.getId()))
                    .orElseThrow(() -> new NotFoundException("error.postNotFound"));
            case MOC -> mocs.findById(id)
                    .map(m -> new TargetInfo(m.getAuthor().getId(), m.getTitle(), "/mocs/" + m.getSlug()))
                    .orElseThrow(() -> new NotFoundException("error.mocNotFound"));
            case LISTING -> listings.findById(id)
                    .map(l -> new TargetInfo(l.getSeller().getId(), l.getSet().getName(), "/market/" + l.getId()))
                    .orElseThrow(() -> new NotFoundException("error.listingNotFound"));
        };
    }

    private static Comment.Target target(String type) {
        try {
            return Comment.Target.valueOf(type.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new NotFoundException("error.commentNotFound");
        }
    }

    private static CommentView view(Comment c, User viewer) {
        return new CommentView(c.getId(), CollectorRef.of(c.getAuthor()), c.getText(),
                viewer != null && (viewer.getId().equals(c.getAuthor().getId()) || viewer.getRole() == Role.ADMIN), c.getCreatedAt());
    }

}
