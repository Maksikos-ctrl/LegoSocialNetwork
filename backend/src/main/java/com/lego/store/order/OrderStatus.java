package com.lego.store.order;

public enum OrderStatus {
    /** Waiting for the customer to finish paying on Stripe Checkout. */
    PENDING_PAYMENT, PAID, ASSEMBLING, SHIPPED, DELIVERED, CANCELLED;

    public boolean cancellable() {
        return this == PENDING_PAYMENT || this == PAID;
    }
}
