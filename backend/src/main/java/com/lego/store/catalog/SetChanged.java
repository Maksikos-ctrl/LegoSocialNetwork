package com.lego.store.catalog;

import java.math.BigDecimal;

/** Published when a set's price or stock changes; wishlist alerts listen to it. */
public record SetChanged(Long setId, BigDecimal oldPrice, BigDecimal newPrice, int oldStock, int newStock) {

    public boolean priceDropped() {
        return oldPrice != null && newPrice != null && newPrice.compareTo(oldPrice) < 0;
    }

    public boolean backInStock() {
        return oldStock <= 0 && newStock > 0;
    }
}
