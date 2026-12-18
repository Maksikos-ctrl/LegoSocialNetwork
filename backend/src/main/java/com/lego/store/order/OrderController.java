package com.lego.store.order;

import com.lego.store.order.OrderDtos.*;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Cart & orders")
public class OrderController {

    private final OrderService orderService;

    @PostMapping("/cart/quote")
    public Quote quote(@Valid @RequestBody QuoteRequest request, @AuthenticationPrincipal User user) {
        return orderService.quote(request, user);
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResult checkout(@Valid @RequestBody CheckoutRequest request, @AuthenticationPrincipal User user) {
        return orderService.checkout(request, user);
    }

    @GetMapping("/orders")
    public List<OrderView> myOrders(@AuthenticationPrincipal User user) {
        return orderService.myOrders(user);
    }

    @GetMapping("/orders/{number}")
    public OrderView myOrder(@PathVariable String number, @AuthenticationPrincipal User user) {
        return orderService.myOrder(number, user);
    }

    @PostMapping("/orders/{number}/confirm")
    public OrderView confirm(@PathVariable String number, @RequestParam("session_id") String sessionId,
                             @AuthenticationPrincipal User user) {
        return orderService.confirmStripe(number, sessionId, user);
    }

    @PostMapping("/orders/{number}/pay")
    public PaymentLink pay(@PathVariable String number, @AuthenticationPrincipal User user) {
        return orderService.payAgain(number, user);
    }

    @PostMapping("/orders/{number}/cancel")
    public OrderView cancel(@PathVariable String number, @AuthenticationPrincipal User user) {
        return orderService.cancel(number, user);
    }
}
