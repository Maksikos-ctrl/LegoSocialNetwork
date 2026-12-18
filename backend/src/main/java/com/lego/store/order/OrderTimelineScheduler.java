package com.lego.store.order;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderTimelineScheduler {

    private final OrderService orders;

    @Scheduled(fixedDelayString = "PT20S", initialDelayString = "PT20S")
    public void tick() {
        int moved = orders.advanceTimeline(Instant.now());
        if (moved > 0) log.debug("Moved {} orders along the delivery timeline", moved);
    }
}
