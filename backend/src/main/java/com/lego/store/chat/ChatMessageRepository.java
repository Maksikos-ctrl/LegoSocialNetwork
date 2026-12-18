package com.lego.store.chat;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @Query("select m from ChatMessage m where m.conversation.id = :conversationId and m.sentAt < :before order by m.sentAt desc")
    List<ChatMessage> page(Long conversationId, Instant before, Pageable pageable);

    @Query("""
            select count(m) from ChatMessage m where m.conversation.id = :conversationId
            and m.sender.id <> :userId and m.sentAt > :since""")
    long unread(Long conversationId, Long userId, Instant since);
}
