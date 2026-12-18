package com.lego.store.config;

import com.lego.store.catalog.LegoSet;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.chat.Comment;
import com.lego.store.chat.CommentRepository;
import com.lego.store.market.Deal;
import com.lego.store.market.DealRepository;
import com.lego.store.market.Listing;
import com.lego.store.market.ListingRepository;
import com.lego.store.moc.Moc;
import com.lego.store.moc.MocPart;
import com.lego.store.moc.MocRepository;
import com.lego.store.moc.PartsCatalog;
import com.lego.store.order.CustomerOrder;
import com.lego.store.order.OrderItem;
import com.lego.store.order.OrderRepository;
import com.lego.store.order.OrderStatus;
import com.lego.store.social.CollectionItem;
import com.lego.store.social.CollectionRepository;
import com.lego.store.user.Handles;
import com.lego.store.user.Role;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Brings an empty shop to life for demos: three collectors with collections, MOCs, marketplace
 * listings with seller reviews, comments, and two months of orders so the admin charts have data.
 * Runs once, only while there are no MOCs and no listings. Turn off with DEMO_COMMUNITY=false.
 */
@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
public class DemoCommunitySeeder implements ApplicationRunner {

    private final AppProperties props;
    private final UserRepository users;
    private final LegoSetRepository sets;
    private final CollectionRepository collection;
    private final MocRepository mocs;
    private final ListingRepository listings;
    private final DealRepository deals;
    private final CommentRepository comments;
    private final OrderRepository orders;
    private final PasswordEncoder encoder;
    private final Handles handles;
    private final EntityManager em;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (props.demo() == null || !props.demo().community() || mocs.count() > 0 || listings.count() > 0 || sets.count() == 0) return;
        var all = sets.findAll();
        var bySlugPart = new HashMap<String, LegoSet>();
        all.forEach(s -> bySlugPart.put(s.getSetNumber(), s));
        var random = new Random(42);

        var lena = user("Lena", "Horváthová", "lena", "#f97316", "Castles, trains and modular buildings. Building since 1998.");
        var tomas = user("Tomáš", "Novák", "tomas", "#0057a8", "Technic fan: if it has gears, I want it.");
        var masha = user("Masha", "Ivanova", "masha", "#a855f7", "Botanicals and tiny MOCs for my desk.");
        var people = List.of(lena, tomas, masha);

        // collections
        for (var u : people) {
            var picks = new ArrayList<>(all);
            Collections.shuffle(picks, random);
            picks.stream().limit(6 + random.nextInt(8)).forEach(s ->
                    collection.save(CollectionItem.builder().user(u).set(s).source(CollectionItem.Source.MANUAL).build()));
        }

        // MOCs
        var house = moc(lena, "Little brick cottage", "medium", null,
                "A cosy cottage with a red roof and a tiny garden. Fits on a 16×16 base and is a good first MOC.",
                List.of("Lay out the 6×8 plates as the floor and add the tan tiles for the path.",
                        "Build the walls four bricks high, leaving gaps for the door and two windows.",
                        "Insert the windows and the door, then close the walls with 1×4 bricks.",
                        "Stack the slopes on both sides to form the roof and finish the ridge with 2×2 tiles.",
                        "Plant the flowers along the path. Done!"),
                """
                3036, Dark Bluish Gray, 2
                3001, White, 24
                3010, White, 12
                3004, White, 10
                60592, White, 2
                60601, Trans-Clear, 2
                3039, Red, 18
                3040, Red, 8
                3068b, Tan, 8
                3742, Yellow, 6
                3741, Green, 6
                """, random);
        var buggy = moc(tomas, "Technic dune buggy", "hard", bySlugPart.get("42151-1"),
                "An alternate build with working steering and suspension. Most parts come from the base set, the list covers the whole model.",
                List.of("Build the chassis from the two 15L beams joined by 7L beams.",
                        "Attach the steering rack and connect it to the steering wheel axle.",
                        "Add the suspension arms with long pins and fit the wheels.",
                        "Finish the roll cage and the seat."),
                """
                32278, Black, 4
                32524, Black, 8
                32523, Red, 12
                2780, Black, 60
                6558, Blue, 24
                3705, Black, 6
                3706, Black, 4
                3749, Tan, 10
                3829, Black, 1
                """, random);
        var bonsai = moc(masha, "Desk bonsai in a blue pot", "easy", null,
                "A small bonsai tree you can build in twenty minutes. Swap the pink plates for green ones to change the season.",
                List.of("Build the pot from dark blue bricks around a 4×4 core.",
                        "Stack brown round bricks for the trunk, bending it with jumper plates.",
                        "Cover the branches with pink round plates."),
                """
                3001, Dark Blue, 4
                3003, Dark Blue, 4
                3941, Reddish Brown, 3
                3062b, Reddish Brown, 8
                3794, Reddish Brown, 6
                4073, Pink, 40
                4073, Bright Pink, 20
                3022, Dark Bluish Gray, 2
                """, random);
        house.setLikeCount(2);
        buggy.setLikeCount(1);
        bonsai.setLikeCount(3);

        // marketplace
        var l1 = listing(lena, all.get(1), Listing.Condition.COMPLETE, Listing.Kind.SALE, discount(all.get(1), 0.75), null,
                "Built once, kept on a shelf. All parts, instructions and the box.", "Bratislava");
        var l2 = listing(tomas, all.get(5), Listing.Condition.SEALED, Listing.Kind.SALE_OR_TRADE, discount(all.get(5), 0.9),
                "a Technic supercar or Icons set", "Sealed, the box has a small dent on one corner.", "Brno");
        listing(masha, all.get(9), Listing.Condition.INCOMPLETE, Listing.Kind.SALE, discount(all.get(9), 0.5), null,
                "Missing two small plates (listed in the comments), otherwise complete.", "Košice");
        listing(lena, all.get(14), Listing.Condition.COMPLETE, Listing.Kind.TRADE, null, "any Botanicals set",
                "Would love to swap this for flowers!", "Bratislava");
        listing(tomas, all.get(20), Listing.Condition.SEALED, Listing.Kind.SALE, discount(all.get(20), 0.95), null,
                "New, never opened.", "Praha");

        // finished deals with reviews, so sellers have ratings
        review(l1, masha, 5, "Quick and friendly, the set was exactly as described.");
        var sold = listing(tomas, all.get(3), Listing.Condition.COMPLETE, Listing.Kind.SALE, discount(all.get(3), 0.7), null,
                "Complete with box.", "Brno");
        review(sold, lena, 4, "Well packed, arrived in two days.");
        review(listing(masha, all.get(7), Listing.Condition.COMPLETE, Listing.Kind.SALE, discount(all.get(7), 0.6), null,
                "Complete.", "Košice"), tomas, 5, "Lovely seller, thanks!");

        comment(Comment.Target.MOC, house.getId(), masha, "So cute! Building it this weekend.");
        comment(Comment.Target.MOC, house.getId(), tomas, "Nice roof technique.");
        comment(Comment.Target.MOC, bonsai.getId(), lena, "Love the pink, looks like spring.");
        comment(Comment.Target.LISTING, l2.getId(), lena, "Would you swap for the Icons Bonsai?");

        seedOrders(people, all, random);
        log.info("Seeded the demo community: {} collectors, {} MOCs, {} listings", people.size(), mocs.count(), listings.count());
    }

    private User user(String first, String last, String handle, String color, String bio) {
        var email = handle + "@demo.brickhouse.dev";
        return users.findByEmailIgnoreCase(email).orElseGet(() -> users.save(User.builder()
                .email(email)
                // nobody can sign in as a demo collector
                .password(encoder.encode(UUID.randomUUID().toString()))
                .firstName(first).lastName(last).role(Role.USER)
                .handle(handles.generate(handle, email))
                .avatarColor(color).bio(bio).lang("en")
                .build()));
    }

    private Moc moc(User author, String title, String difficulty, LegoSet base, String description, List<String> steps,
                    String parts, Random random) {
        var rows = PartsCatalog.parse(parts);
        var moc = Moc.builder().author(author).title(title).difficulty(difficulty).baseSet(base).description(description)
                .steps(new ArrayList<>(steps)).pieces(rows.stream().mapToInt(PartsCatalog.Row::quantity).sum()).build();
        rows.forEach(r -> moc.addPart(MocPart.builder().partNumber(r.partNumber()).name(r.name()).color(r.color())
                .colorHex(r.colorHex()).quantity(r.quantity()).unitPrice(r.unitPrice()).build()));
        mocs.save(moc);
        moc.setSlug(com.lego.store.catalog.Slugs.of(title) + "-" + moc.getId());
        return moc;
    }

    private Listing listing(User seller, LegoSet set, Listing.Condition condition, Listing.Kind kind, BigDecimal price,
                            String wants, String description, String location) {
        return listings.save(Listing.builder().seller(seller).set(set).condition(condition).kind(kind).price(price)
                .wants(wants).description(description).location(location).build());
    }

    private void review(Listing listing, User buyer, int rating, String text) {
        listing.setStatus(Listing.Status.SOLD);
        deals.save(Deal.builder().listing(listing).buyer(buyer).seller(listing.getSeller()).type(Deal.Type.BUY)
                .price(listing.getPrice()).status(Deal.Status.COMPLETED).rating(rating).review(text)
                .reviewedAt(Instant.now()).updatedAt(Instant.now()).build());
    }

    private void comment(Comment.Target target, Long id, User author, String text) {
        comments.save(Comment.builder().targetType(target).targetId(id).author(author).text(text).build());
    }

    private static BigDecimal discount(LegoSet set, double factor) {
        return set.getPrice().multiply(BigDecimal.valueOf(factor)).setScale(0, RoundingMode.HALF_UP);
    }

    /** About sixty delivered orders over the last two months, for the admin dashboard. */
    private void seedOrders(List<User> people, List<LegoSet> all, Random random) {
        var now = Instant.now();
        for (int i = 0; i < 60; i++) {
            var customer = people.get(random.nextInt(people.size()));
            var created = now.minus(Duration.ofHours(1 + random.nextInt(60 * 24)));
            var order = CustomerOrder.builder()
                    .number("BH-D" + (10000 + i)).customer(customer)
                    .fullName(customer.fullName()).phone("+421 900 000 000").country("Slovakia").city("Bratislava")
                    .street("Demo street " + (i + 1)).postalCode("811 01").deliveryMethod("courier").paymentMethod("card")
                    .paymentLast4("4242").promoCode(null).build();
            var subtotal = BigDecimal.ZERO;
            int lines = 1 + (random.nextInt(4) == 0 ? 1 : 0);
            for (int l = 0; l < lines; l++) {
                var set = all.get((int) Math.abs(random.nextGaussian() * all.size() / 3) % all.size());
                int qty = random.nextInt(5) == 0 ? 2 : 1;
                order.addItem(OrderItem.builder().set(set).setNumber(set.getSetNumber()).slug(set.getSlug()).name(set.getName())
                        .imageUrl(set.getImageUrl()).unitPrice(set.getPrice()).quantity(qty).build());
                subtotal = subtotal.add(set.getPrice().multiply(BigDecimal.valueOf(qty)));
            }
            var shipping = subtotal.compareTo(BigDecimal.valueOf(99)) >= 0 ? BigDecimal.ZERO : new BigDecimal("4.99");
            var status = created.isAfter(now.minus(Duration.ofDays(2))) ? OrderStatus.SHIPPED
                    : random.nextInt(14) == 0 ? OrderStatus.CANCELLED : OrderStatus.DELIVERED;
            order.setSubtotal(subtotal);
            order.setDiscount(BigDecimal.ZERO);
            order.setShipping(shipping);
            order.setPointsDiscount(BigDecimal.ZERO);
            order.setTotal(subtotal.add(shipping));
            order.moveTo(OrderStatus.PAID);
            order.moveTo(status);
            if (status == OrderStatus.SHIPPED || status == OrderStatus.DELIVERED) order.setTrackingNumber("BH" + (100000000 + i) + "SK");
            orders.save(order);
            orders.flush();
            // back-date it (createdAt is set by auditing on insert)
            em.createQuery("update CustomerOrder o set o.createdAt = :at, o.statusChangedAt = :at where o.id = :id")
                    .setParameter("at", created).setParameter("id", order.getId()).executeUpdate();
            em.createQuery("update OrderStatusEvent e set e.at = :at where e.order.id = :id")
                    .setParameter("at", created).setParameter("id", order.getId()).executeUpdate();
        }
    }
}
