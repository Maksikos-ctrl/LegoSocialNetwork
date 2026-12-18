package com.lego.store.order;

/** Published after an order moves to a new status; emails and loyalty hooks listen to it. */
public record OrderStatusChanged(Long orderId, OrderStatus status) {}
