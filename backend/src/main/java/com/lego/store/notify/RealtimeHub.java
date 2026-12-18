package com.lego.store.notify;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Server-sent event streams of signed-in users (one per open tab). Pushes notifications and chat
 * messages the moment they happen. Works in a single API instance; several instances would need a
 * shared broker (Redis pub/sub, Postgres LISTEN/NOTIFY) in front of it.
 */
@Slf4j
@Component
public class RealtimeHub {

    private static final long TIMEOUT = Duration.ofMinutes(30).toMillis();

    private final Map<Long, List<SseEmitter>> streams = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long userId) {
        var emitter = new SseEmitter(TIMEOUT);
        var list = streams.computeIfAbsent(userId, id -> new CopyOnWriteArrayList<>());
        list.add(emitter);
        Runnable remove = () -> list.remove(emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(e -> remove.run());
        try {
            emitter.send(SseEmitter.event().name("ready").data("ok"));
        } catch (IOException e) {
            remove.run();
        }
        return emitter;
    }

    public void send(Long userId, String event, Object data) {
        var list = streams.get(userId);
        if (list == null) return;
        for (var emitter : list) {
            try {
                emitter.send(SseEmitter.event().name(event).data(data));
            } catch (IOException | IllegalStateException e) {
                list.remove(emitter);
            }
        }
    }

    public boolean online(Long userId) {
        var list = streams.get(userId);
        return list != null && !list.isEmpty();
    }

    /** Keeps proxies from closing idle streams. */
    @Scheduled(fixedDelay = 25_000)
    void heartbeat() {
        streams.forEach((userId, list) -> {
            for (var emitter : list) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException | IllegalStateException e) {
                    list.remove(emitter);
                }
            }
        });
    }

    int connections() {
        return streams.values().stream().mapToInt(List::size).sum();
    }
}
