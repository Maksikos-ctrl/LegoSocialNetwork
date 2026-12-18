package com.lego.store.points;

import com.lego.store.config.AppProperties;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;

/**
 * Loyalty points: earned on purchases (per whole euro), reviews and sign-up;
 * spent at checkout where each point is worth a fixed amount.
 */
@Service
@RequiredArgsConstructor
public class PointsService {

    private final PointsEntryRepository entries;
    private final UserRepository users;
    private final AppProperties props;

    public record PointsEntryView(int amount, PointsReason reason, String reference, Instant createdAt) {}

    public record PointsView(int balance, BigDecimal balanceValue, int perEuro, BigDecimal pointValue,
                             int reviewBonus, List<PointsEntryView> history) {}

    @Transactional
    public void add(User user, int amount, PointsReason reason, String reference) {
        if (amount == 0) return;
        var managed = users.findById(user.getId()).orElseThrow();
        managed.setPoints(Math.max(0, managed.getPoints() + amount));
        user.setPoints(managed.getPoints());
        entries.save(PointsEntry.builder().user(managed).amount(amount).reason(reason).reference(reference).build());
    }

    /** Points earned for an order total. */
    public int earnedFor(BigDecimal total) {
        return total.setScale(0, RoundingMode.DOWN).intValue() * props.loyalty().perEuro();
    }

    /** Euro value of a number of points. */
    public BigDecimal valueOf(int points) {
        return props.loyalty().pointValue().multiply(BigDecimal.valueOf(points)).setScale(2, RoundingMode.DOWN);
    }

    /** How many points to spend so that the discount does not exceed {@code maxDiscount}. */
    public int usable(int balance, BigDecimal maxDiscount) {
        if (maxDiscount.signum() <= 0) return 0;
        int byValue = maxDiscount.divide(props.loyalty().pointValue(), 0, RoundingMode.DOWN).intValue();
        return Math.min(balance, byValue);
    }

    @Transactional(readOnly = true)
    public PointsView view(User user) {
        var fresh = users.findById(user.getId()).orElseThrow();
        var history = entries.findTop50ByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(e -> new PointsEntryView(e.getAmount(), e.getReason(), e.getReference(), e.getCreatedAt()))
                .toList();
        var loyalty = props.loyalty();
        return new PointsView(fresh.getPoints(), valueOf(fresh.getPoints()), loyalty.perEuro(), loyalty.pointValue(),
                loyalty.reviewBonus(), history);
    }
}
