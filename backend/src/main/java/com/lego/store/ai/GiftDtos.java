package com.lego.store.ai;

import com.lego.store.catalog.CatalogDtos.SetCard;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public final class GiftDtos {
    private GiftDtos() {}

    public record GiftRequest(
            @Min(1) @Max(99) int age,
            @NotNull @DecimalMin("5") @DecimalMax("2000") BigDecimal budget,
            @Size(max = 300) String interests,
            @Size(max = 60) String occasion
    ) {}

    public record GiftPick(SetCard set, String reason) {}

    /** {@code ai} tells whether Claude chose the sets or the built-in matching did. */
    public record GiftAnswer(List<GiftPick> picks, String summary, boolean ai) {}
}
