package com.lego.store.chat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    Optional<Conversation> findByUserAIdAndUserBId(Long userA, Long userB);

    @Query("""
            select c from Conversation c join fetch c.userA join fetch c.userB
            where (c.userA.id = :userId or c.userB.id = :userId) and c.lastMessageAt is not null
            order by c.lastMessageAt desc""")
    List<Conversation> forUser(Long userId);
}
