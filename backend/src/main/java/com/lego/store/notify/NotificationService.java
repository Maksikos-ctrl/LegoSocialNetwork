package com.lego.store.notify;

import com.lego.store.social.SocialDtos.CollectorRef;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notifications;
    private final UserRepository users;
    private final RealtimeHub hub;
    private final ApplicationEventPublisher events;

    public record NotificationView(Long id, NotificationType type, CollectorRef actor, String subject, String link,
                                   boolean read, Instant createdAt) {
        static NotificationView of(Notification n) {
            return new NotificationView(n.getId(), n.getType(), n.getActor() == null ? null : CollectorRef.of(n.getActor()),
                    n.getSubject(), n.getLink(), n.isRead(), n.getCreatedAt());
        }
    }

    public record Inbox(List<NotificationView> items, long unread) {}

    /** Published inside the transaction, delivered to open browser tabs once it commits. */
    record Created(Long recipientId, NotificationView view) {}

    /** Records a notification and pushes it live. Nothing happens when people act on their own things. */
    @Transactional
    public void notify(Long recipientId, User actor, NotificationType type, String subject, String link) {
        if (recipientId == null || (actor != null && recipientId.equals(actor.getId()))) return;
        var saved = notifications.save(Notification.builder()
                .recipient(users.getReferenceById(recipientId))
                .actor(actor == null ? null : users.findById(actor.getId()).orElse(null))
                .type(type)
                .subject(subject == null ? null : subject.length() > 200 ? subject.substring(0, 197) + "…" : subject)
                .link(link)
                .createdAt(Instant.now())
                .build());
        events.publishEvent(new Created(recipientId, NotificationView.of(saved)));
    }

    @TransactionalEventListener(fallbackExecution = true)
    void push(Created event) {
        hub.send(event.recipientId(), "notification", event.view());
    }

    @Transactional(readOnly = true)
    public Inbox inbox(User user, int limit) {
        var items = notifications.findByRecipientIdOrderByCreatedAtDesc(user.getId(), PageRequest.of(0, Math.clamp(limit, 1, 50)))
                .stream().map(NotificationView::of).toList();
        return new Inbox(items, notifications.countByRecipientIdAndReadFalse(user.getId()));
    }

    @Transactional
    public Inbox readAll(User user) {
        notifications.markAllRead(user.getId());
        return inbox(user, 30);
    }
}
