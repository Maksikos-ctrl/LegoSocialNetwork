package com.lego.store.chat;

import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.notify.RealtimeHub;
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
public class ChatService {

    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final UserRepository users;
    private final RealtimeHub hub;
    private final ApplicationEventPublisher events;

    public record ConversationView(Long id, CollectorRef with, boolean online, String lastText, boolean lastMine,
                                   Instant lastMessageAt, long unread) {}

    public record MessageView(Long id, Long conversationId, String sender, boolean mine, String text, Instant sentAt) {}

    public record ChatThread(Long id, CollectorRef with, boolean online, List<MessageView> messages, boolean more) {}

    public record SendRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 2000) String text) {}

    record Delivered(Long recipientId, MessageView forRecipient) {}

    @Transactional
    public ChatThread open(String handle, User me) {
        var other = users.findByHandleIgnoreCase(handle).orElseThrow(() -> new NotFoundException("error.collectorNotFound"));
        if (other.getId().equals(me.getId())) throw new BusinessException("error.chatSelf");
        long a = Math.min(me.getId(), other.getId()), b = Math.max(me.getId(), other.getId());
        var conversation = conversations.findByUserAIdAndUserBId(a, b).orElseGet(() -> conversations.save(Conversation.builder()
                .userA(users.getReferenceById(a)).userB(users.getReferenceById(b)).build()));
        return thread(conversation.getId(), null, me);
    }

    @Transactional
    public ChatThread thread(Long id, Instant before, User me) {
        var conversation = mine(id, me);
        var page = messages.page(id, before == null ? Instant.now().plusSeconds(60) : before, PageRequest.of(0, 41));
        boolean more = page.size() > 40;
        var list = page.stream().limit(40).map(m -> view(m, me.getId())).toList().reversed();
        conversation.markRead(me.getId(), Instant.now());
        var other = conversation.other(me.getId());
        return new ChatThread(id, CollectorRef.of(other), hub.online(other.getId()), list, more);
    }

    @Transactional
    public MessageView send(Long id, String text, User me) {
        var conversation = mine(id, me);
        var clean = text.strip();
        if (clean.isEmpty()) throw new BusinessException("validation.message");
        var now = Instant.now();
        var message = messages.save(ChatMessage.builder()
                .conversation(conversation).sender(users.getReferenceById(me.getId())).text(clean).sentAt(now).build());
        conversation.setLastText(clean.length() > 200 ? clean.substring(0, 197) + "…" : clean);
        conversation.setLastSenderId(me.getId());
        conversation.setLastMessageAt(now);
        conversation.markRead(me.getId(), now);
        var other = conversation.other(me.getId());
        var forRecipient = new MessageView(message.getId(), id, me.getHandle(), false, clean, now);
        events.publishEvent(new Delivered(other.getId(), forRecipient));
        return new MessageView(message.getId(), id, me.getHandle(), true, clean, now);
    }

    @TransactionalEventListener(fallbackExecution = true)
    void push(Delivered event) {
        hub.send(event.recipientId(), "message", event.forRecipient());
    }

    @Transactional(readOnly = true)
    public List<ConversationView> list(User me) {
        return conversations.forUser(me.getId()).stream().map(c -> {
            var other = c.other(me.getId());
            return new ConversationView(c.getId(), CollectorRef.of(other), hub.online(other.getId()), c.getLastText(),
                    me.getId().equals(c.getLastSenderId()), c.getLastMessageAt(),
                    messages.unread(c.getId(), me.getId(), since(c, me)));
        }).toList();
    }

    @Transactional(readOnly = true)
    public long unread(User me) {
        return conversations.forUser(me.getId()).stream()
                .mapToLong(c -> messages.unread(c.getId(), me.getId(), since(c, me)))
                .sum();
    }

    private static Instant since(Conversation c, User me) {
        var read = c.readBy(me.getId());
        return read == null ? Instant.EPOCH : read;
    }

    private Conversation mine(Long id, User me) {
        return conversations.findById(id).filter(c -> c.involves(me.getId()))
                .orElseThrow(() -> new NotFoundException("error.chatNotFound"));
    }

    private static MessageView view(ChatMessage m, Long me) {
        return new MessageView(m.getId(), m.getConversation().getId(), m.getSender().getHandle(),
                m.getSender().getId().equals(me), m.getText(), m.getSentAt());
    }
}
