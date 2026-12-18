package com.lego.store.mail;

import com.lego.store.auth.UserRegistered;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.catalog.SetChanged;
import com.lego.store.config.AppProperties;
import com.lego.store.mail.MailTemplates.Row;
import com.lego.store.order.OrderRepository;
import com.lego.store.order.OrderStatusChanged;
import com.lego.store.points.PointsService;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import com.lego.store.wishlist.WishlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.ArrayList;
import java.util.List;

/** Turns domain events into emails, after the transaction commits and off the request thread. */
@Component
@RequiredArgsConstructor
public class MailListeners {

    private final MailService mail;
    private final MailTemplates tpl;
    private final UserRepository users;
    private final OrderRepository orders;
    private final LegoSetRepository sets;
    private final WishlistRepository wishlist;
    private final PointsService points;
    private final AppProperties props;

    @Async
    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void welcome(UserRegistered event) {
        users.findById(event.userId()).ifPresent(user -> {
            String lang = user.langOrDefault();
            int bonus = props.loyalty().welcomeBonus();
            var m = tpl.render(lang, tpl.t(lang, "mail.welcome.subject"), user.getFirstName(),
                    List.of(tpl.t(lang, "mail.welcome.body", bonus, tpl.money(lang, points.valueOf(bonus)))),
                    List.of(), tpl.t(lang, "mail.welcome.cta"), tpl.link("/catalog"), null);
            mail.send(user.getEmail(), m.subject(), m.html());
        });
    }

    @Async
    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void orderStatus(OrderStatusChanged event) {
        orders.findById(event.orderId()).ifPresent(order -> {
            User user = order.getCustomer();
            String lang = user.langOrDefault();
            String n = order.getNumber();
            String cta = tpl.t(lang, "mail.order.cta");
            String url = tpl.link("/orders/" + n);
            MailTemplates.Mail m = switch (event.status()) {
                case PAID -> {
                    var rows = new ArrayList<Row>();
                    order.getItems().forEach(i -> rows.add(new Row(i.getQuantity() + " × " + i.getName(),
                            tpl.money(lang, i.getUnitPrice().multiply(java.math.BigDecimal.valueOf(i.getQuantity()))))));
                    rows.add(new Row(tpl.t(lang, "mail.order.total"), tpl.money(lang, order.getTotal())));
                    var text = new ArrayList<>(List.of(tpl.t(lang, "mail.order.body")));
                    if (order.getPointsEarned() > 0) text.add(tpl.t(lang, "mail.order.points", order.getPointsEarned()));
                    yield tpl.render(lang, tpl.t(lang, "mail.order.subject", n), user.getFirstName(), text, rows, cta, url, null);
                }
                case SHIPPED -> tpl.render(lang, tpl.t(lang, "mail.shipped.subject", n), user.getFirstName(),
                        List.of(tpl.t(lang, "mail.shipped.body", order.getTrackingNumber())), List.of(), cta, url, null);
                case CANCELLED -> tpl.render(lang, tpl.t(lang, "mail.cancelled.subject", n), user.getFirstName(),
                        List.of(tpl.t(lang, "mail.cancelled.body")), List.of(), cta, url, null);
                default -> null;
            };
            if (m != null) mail.send(user.getEmail(), m.subject(), m.html());
        });
    }

    @Async
    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void wishlistAlerts(SetChanged event) {
        if (!event.priceDropped() && !event.backInStock()) return;
        var set = sets.findById(event.setId()).orElse(null);
        if (set == null) return;
        String url = tpl.link("/sets/" + set.getSlug());
        if (event.priceDropped()) {
            for (var item : wishlist.findBySetIdAndNotifyPriceTrue(set.getId())) {
                var user = item.getUser();
                String lang = user.langOrDefault();
                var m = tpl.render(lang, tpl.t(lang, "mail.priceDrop.subject", set.getName()), user.getFirstName(),
                        List.of(tpl.t(lang, "mail.priceDrop.body", set.getName(),
                                tpl.money(lang, event.newPrice()), tpl.money(lang, event.oldPrice()))),
                        List.of(), tpl.t(lang, "mail.viewSet"), url, tpl.t(lang, "mail.manageAlerts"));
                mail.send(user.getEmail(), m.subject(), m.html());
            }
        }
        if (event.backInStock()) {
            for (var item : wishlist.findBySetIdAndNotifyStockTrue(set.getId())) {
                var user = item.getUser();
                String lang = user.langOrDefault();
                var m = tpl.render(lang, tpl.t(lang, "mail.backInStock.subject", set.getName()), user.getFirstName(),
                        List.of(tpl.t(lang, "mail.backInStock.body", set.getName(), event.newStock())),
                        List.of(), tpl.t(lang, "mail.viewSet"), url, tpl.t(lang, "mail.manageAlerts"));
                mail.send(user.getEmail(), m.subject(), m.html());
            }
        }
    }
}
