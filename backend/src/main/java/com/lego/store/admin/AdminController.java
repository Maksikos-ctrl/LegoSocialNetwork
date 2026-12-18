package com.lego.store.admin;

import com.lego.store.admin.AdminDtos.*;
import com.lego.store.common.PageResponse;
import com.lego.store.order.OrderDtos.OrderView;
import com.lego.store.order.OrderRepository;
import com.lego.store.order.OrderService;
import com.lego.store.common.NotFoundException;
import com.lego.store.user.User;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.DateTimeException;
import java.time.ZoneId;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@Tag(name = "Admin: dashboard")
public class AdminController {

    private final AdminService admin;
    private final OrderService orderService;
    private final OrderRepository orders;

    @GetMapping("/stats")
    public Stats stats(@RequestParam(defaultValue = "30") int days, @RequestParam(defaultValue = "UTC") String tz) {
        ZoneId zone;
        try {
            zone = ZoneId.of(tz);
        } catch (DateTimeException e) {
            zone = ZoneId.of("UTC");
        }
        return admin.stats(days, zone);
    }

    @GetMapping("/orders")
    public PageResponse<OrderRow> orders(@RequestParam(required = false) String status, @RequestParam(required = false) String q,
                                         @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return admin.orders(status, q, page, size);
    }

    @GetMapping("/orders/{number}")
    @Transactional(readOnly = true)
    public OrderView order(@PathVariable String number) {
        return orders.findByNumber(number).map(OrderView::of).orElseThrow(() -> new NotFoundException("error.orderNotFound"));
    }

    @PutMapping("/orders/{number}/status")
    public OrderView move(@PathVariable String number, @Valid @RequestBody StatusChange change) {
        return orderService.adminMove(number, change.status());
    }

    @GetMapping("/users")
    public PageResponse<UserRow> users(@RequestParam(required = false) String q,
                                       @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return admin.users(q, page, size);
    }

    @PatchMapping("/users/{id}")
    public UserRow changeUser(@PathVariable Long id, @RequestBody UserChange change, @AuthenticationPrincipal User me) {
        return admin.changeUser(id, change, me);
    }

    @GetMapping("/sets/{id}")
    public SetEdit set(@PathVariable Long id) {
        return admin.set(id);
    }
}
