package com.lego.store.chat;

import com.lego.store.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/** A private chat between two collectors. userA always has the smaller id. */
@Entity
@Table(name = "conversation", uniqueConstraints = @UniqueConstraint(columnNames = {"user_a_id", "user_b_id"}))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Conversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_a_id")
    private User userA;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_b_id")
    private User userB;

    @Column(length = 200)
    private String lastText;

    private Long lastSenderId;

    private Instant lastMessageAt;

    /** When each side last opened the conversation; messages after it are unread. */
    @Column(name = "read_by_a")
    private Instant readByA;
    @Column(name = "read_by_b")
    private Instant readByB;

    public boolean involves(Long userId) {
        return userA.getId().equals(userId) || userB.getId().equals(userId);
    }

    public User other(Long userId) {
        return userA.getId().equals(userId) ? userB : userA;
    }

    public Instant readBy(Long userId) {
        return userA.getId().equals(userId) ? readByA : readByB;
    }

    public void markRead(Long userId, Instant at) {
        if (userA.getId().equals(userId)) readByA = at;
        else readByB = at;
    }
}
