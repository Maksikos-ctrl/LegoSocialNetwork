package com.lego.store.moc;

import com.lego.store.social.SocialDtos.CollectorRef;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class MocDtos {
    private MocDtos() {}

    public record BaseSetRef(Long id, String slug, String setNumber, String name, String imageUrl) {}

    public record MocCard(Long id, String slug, String title, String image, CollectorRef author, BaseSetRef baseSet,
                          String difficulty, int pieces, int lots, BigDecimal partsPrice, int likeCount, boolean likedByMe,
                          long comments, List<String> palette, Instant createdAt) {}

    public record PartView(Long id, String partNumber, String name, String color, String colorHex, int quantity,
                           BigDecimal unitPrice) {}

    public record MocDetails(MocCard moc, String description, List<String> steps, List<PartView> parts, boolean mine) {}

    public record LikeResult(int likeCount, boolean likedByMe) {}

    public record ParsedParts(List<PartView> parts, int pieces, BigDecimal total) {}
}
