package com.lego.store.market;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.chat.Comment;
import com.lego.store.chat.CommentRepository;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.common.PageResponse;
import com.lego.store.market.MarketDtos.*;
import com.lego.store.notify.NotificationService;
import com.lego.store.notify.NotificationType;
import com.lego.store.social.CollectionItem;
import com.lego.store.social.CollectionRepository;
import com.lego.store.social.ImageStorage;
import com.lego.store.social.SocialDtos.CollectorRef;
import com.lego.store.user.Role;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.Year;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MarketService {

    private final ListingRepository listings;
    private final DealRepository deals;
    private final LegoSetRepository sets;
    private final UserRepository users;
    private final CollectionRepository collection;
    private final CommentRepository comments;
    private final ImageStorage images;
    private final NotificationService notifications;

    // ---- browsing ---------------------------------------------------------

    @Transactional(readOnly = true)
    public PageResponse<ListingView> search(String q, String set, String theme, String kind, String condition,
                                            String seller, String sort, int page, int size, User viewer) {
        var order = switch (sort == null ? "" : sort) {
            case "priceAsc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.desc("createdAt"));
            case "priceDesc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("createdAt"));
            default -> Sort.by(Sort.Order.desc("createdAt"));
        };
        Collection<Listing.Kind> kinds = switch (kind == null ? "" : kind) {
            case "sale" -> List.of(Listing.Kind.SALE, Listing.Kind.SALE_OR_TRADE);
            case "trade" -> List.of(Listing.Kind.TRADE, Listing.Kind.SALE_OR_TRADE);
            default -> List.of(Listing.Kind.values());
        };
        Collection<Listing.Condition> conditions = parse(Listing.Condition.class, condition)
                .map(List::of).orElse(List.of(Listing.Condition.values()));
        var result = listings.search(List.of(Listing.Status.ACTIVE, Listing.Status.RESERVED),
                q == null || q.isBlank() ? "" : "%" + q.strip().toLowerCase(Locale.ROOT) + "%",
                set == null ? "" : set, theme == null ? "" : theme, kinds, conditions,
                seller == null ? "" : seller.toLowerCase(Locale.ROOT),
                PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 48), order));
        var stats = new HashMap<Long, SellerStats>();
        var ids = result.getContent().stream().map(Listing::getId).toList();
        Map<Long, Long> counts = ids.isEmpty() ? Map.of() : comments.countsFor(Comment.Target.LISTING, ids).stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        return PageResponse.of(result, l -> view(l, viewer, stats.computeIfAbsent(l.getSeller().getId(), this::stats),
                counts.getOrDefault(l.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public ListingView listing(Long id, User viewer) {
        var l = listings.findById(id).orElseThrow(() -> new NotFoundException("error.listingNotFound"));
        return view(l, viewer, stats(l.getSeller().getId()), comments.countByTargetTypeAndTargetId(Comment.Target.LISTING, id));
    }

    @Transactional(readOnly = true)
    public SetOffers offersFor(Long setId) {
        var row = listings.offersFor(setId).getFirst();
        return new SetOffers((Long) row[0], (BigDecimal) row[1]);
    }

    @Transactional(readOnly = true)
    public SellerProfile seller(String handle, User viewer) {
        var seller = users.findByHandleIgnoreCase(handle).orElseThrow(() -> new NotFoundException("error.collectorNotFound"));
        var stats = stats(seller.getId());
        var active = listings.findBySellerIdOrderByCreatedAtDesc(seller.getId()).stream()
                .filter(l -> l.getStatus() == Listing.Status.ACTIVE || l.getStatus() == Listing.Status.RESERVED)
                .map(l -> view(l, viewer, stats, 0)).toList();
        var reviews = deals.findTop20BySellerIdAndRatingNotNullOrderByReviewedAtDesc(seller.getId()).stream()
                .map(d -> new SellerReview(CollectorRef.of(d.getBuyer()), d.getRating(), d.getReview(),
                        d.getListing().getSet().getName(), d.getReviewedAt()))
                .toList();
        return new SellerProfile(CollectorRef.of(seller), stats, active, reviews);
    }

    @Transactional(readOnly = true)
    public MyMarket mine(User me) {
        var stats = stats(me.getId());
        var own = listings.findBySellerIdOrderByCreatedAtDesc(me.getId()).stream().map(l -> view(l, me, stats, 0)).toList();
        var myDeals = deals.involving(me.getId()).stream().map(d -> dealView(d, me)).toList();
        return new MyMarket(own, myDeals);
    }

    public SellerStats stats(Long sellerId) {
        var row = deals.ratingOf(sellerId).getFirst();
        double avg = row[0] == null ? 0 : ((Number) row[0]).doubleValue();
        return new SellerStats(Math.round(avg * 10) / 10.0, ((Number) row[1]).longValue(),
                deals.countBySellerIdAndStatus(sellerId, Deal.Status.COMPLETED));
    }

    // ---- selling ----------------------------------------------------------

    @Transactional
    public ListingView create(ListingRequest req, MultipartFile image, User me) {
        var set = sets.findById(req.setId()).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        if (req.kind() != Listing.Kind.TRADE && req.price() == null) throw new BusinessException("validation.listingPrice");
        if (req.kind() != Listing.Kind.SALE && (req.wants() == null || req.wants().isBlank())) {
            throw new BusinessException("validation.listingWants");
        }
        String file = image == null || image.isEmpty() ? null : images.store(image);
        var listing = listings.save(Listing.builder()
                .seller(users.findById(me.getId()).orElseThrow())
                .set(set)
                .condition(req.condition())
                .kind(req.kind())
                .price(req.kind() == Listing.Kind.TRADE ? null : req.price())
                .wants(blankToNull(req.wants()))
                .description(blankToNull(req.description()))
                .location(blankToNull(req.location()))
                .image(file)
                .build());
        return view(listing, me, stats(me.getId()), 0);
    }

    @Transactional
    public ListingView update(Long id, ListingUpdate req, User me) {
        var l = own(id, me);
        if (l.getStatus() == Listing.Status.SOLD) throw new BusinessException("error.listingClosed");
        if (req.price() != null && l.getKind() != Listing.Kind.TRADE) l.setPrice(req.price());
        if (req.description() != null) l.setDescription(blankToNull(req.description()));
        if (req.status() == Listing.Status.WITHDRAWN) {
            l.setStatus(Listing.Status.WITHDRAWN);
            deals.findByListingIdAndStatus(id, Deal.Status.REQUESTED).forEach(d -> close(d, Deal.Status.DECLINED, me));
            deals.findByListingIdAndStatus(id, Deal.Status.ACCEPTED).forEach(d -> close(d, Deal.Status.CANCELLED, me));
        } else if (req.status() == Listing.Status.ACTIVE && l.getStatus() == Listing.Status.WITHDRAWN) {
            l.setStatus(Listing.Status.ACTIVE);
        }
        return view(l, me, stats(me.getId()), 0);
    }

    // ---- deals ------------------------------------------------------------

    @Transactional
    public DealView request(Long listingId, DealRequest req, User me) {
        var l = listings.findById(listingId).orElseThrow(() -> new NotFoundException("error.listingNotFound"));
        if (l.getSeller().getId().equals(me.getId())) throw new BusinessException("error.dealOwn");
        if (l.getStatus() != Listing.Status.ACTIVE) throw new BusinessException("error.listingClosed");
        if (req.type() == Deal.Type.BUY && l.getKind() == Listing.Kind.TRADE) throw new BusinessException("error.dealTradeOnly");
        if (req.type() == Deal.Type.TRADE && l.getKind() == Listing.Kind.SALE) throw new BusinessException("error.dealSaleOnly");
        if (req.type() == Deal.Type.TRADE && (req.message() == null || req.message().isBlank())) {
            throw new BusinessException("validation.tradeOffer");
        }
        if (deals.existsByListingIdAndBuyerIdAndStatusIn(listingId, me.getId(), List.of(Deal.Status.REQUESTED, Deal.Status.ACCEPTED))) {
            throw new BusinessException("error.dealExists");
        }
        var deal = deals.save(Deal.builder()
                .listing(l)
                .buyer(users.findById(me.getId()).orElseThrow())
                .seller(l.getSeller())
                .type(req.type())
                .price(req.type() == Deal.Type.BUY ? l.getPrice() : null)
                .message(blankToNull(req.message()))
                .status(Deal.Status.REQUESTED)
                .updatedAt(Instant.now())
                .build());
        notifications.notify(l.getSeller().getId(), me, NotificationType.DEAL_REQUEST, l.getSet().getName(), "/market/deals");
        return dealView(deal, me);
    }

    @Transactional
    public DealView accept(Long dealId, User me) {
        var d = deal(dealId, me);
        requireSeller(d, me);
        if (d.getStatus() != Deal.Status.REQUESTED || d.getListing().getStatus() != Listing.Status.ACTIVE) {
            throw new BusinessException("error.dealState");
        }
        d.setStatus(Deal.Status.ACCEPTED);
        d.setUpdatedAt(Instant.now());
        d.getListing().setStatus(Listing.Status.RESERVED);
        deals.findByListingIdAndStatus(d.getListing().getId(), Deal.Status.REQUESTED).stream()
                .filter(other -> !other.getId().equals(d.getId()))
                .forEach(other -> close(other, Deal.Status.DECLINED, me));
        notifications.notify(d.getBuyer().getId(), me, NotificationType.DEAL_ACCEPTED, d.getListing().getSet().getName(), "/market/deals");
        return dealView(d, me);
    }

    @Transactional
    public DealView decline(Long dealId, User me) {
        var d = deal(dealId, me);
        requireSeller(d, me);
        if (d.getStatus() != Deal.Status.REQUESTED) throw new BusinessException("error.dealState");
        close(d, Deal.Status.DECLINED, me);
        return dealView(d, me);
    }

    /** Either side can call an unfinished deal off; a reserved listing goes back on sale. */
    @Transactional
    public DealView cancel(Long dealId, User me) {
        var d = deal(dealId, me);
        if (d.getStatus() != Deal.Status.REQUESTED && d.getStatus() != Deal.Status.ACCEPTED) throw new BusinessException("error.dealState");
        if (d.getStatus() == Deal.Status.ACCEPTED && d.getListing().getStatus() == Listing.Status.RESERVED) {
            d.getListing().setStatus(Listing.Status.ACTIVE);
        }
        close(d, Deal.Status.CANCELLED, me);
        return dealView(d, me);
    }

    /** The buyer confirms they got the set: the listing is sold and the set joins their collection. */
    @Transactional
    public DealView complete(Long dealId, User me) {
        var d = deal(dealId, me);
        if (!d.getBuyer().getId().equals(me.getId())) throw new NotFoundException("error.dealNotFound");
        if (d.getStatus() != Deal.Status.ACCEPTED) throw new BusinessException("error.dealState");
        d.setStatus(Deal.Status.COMPLETED);
        d.setUpdatedAt(Instant.now());
        var listing = d.getListing();
        listing.setStatus(Listing.Status.SOLD);
        if (!collection.existsByUserIdAndSetId(me.getId(), listing.getSet().getId())) {
            collection.save(CollectionItem.builder().user(d.getBuyer()).set(listing.getSet())
                    .source(CollectionItem.Source.MANUAL).build());
        }
        notifications.notify(d.getSeller().getId(), me, NotificationType.DEAL_COMPLETED, listing.getSet().getName(), "/market/deals");
        return dealView(d, me);
    }

    @Transactional
    public DealView review(Long dealId, ReviewRequest req, User me) {
        var d = deal(dealId, me);
        if (!d.getBuyer().getId().equals(me.getId())) throw new NotFoundException("error.dealNotFound");
        if (d.getStatus() != Deal.Status.COMPLETED) throw new BusinessException("error.dealNotCompleted");
        if (d.getRating() != null) throw new BusinessException("error.dealReviewed");
        d.setRating(req.rating());
        d.setReview(blankToNull(req.review()));
        d.setReviewedAt(Instant.now());
        notifications.notify(d.getSeller().getId(), me, NotificationType.REVIEW, String.valueOf(req.rating()),
                "/market/sellers/" + d.getSeller().getHandle());
        return dealView(d, me);
    }

    // ---- helpers ----------------------------------------------------------

    private void close(Deal d, Deal.Status status, User actor) {
        d.setStatus(status);
        d.setUpdatedAt(Instant.now());
        var other = d.getBuyer().getId().equals(actor.getId()) ? d.getSeller() : d.getBuyer();
        notifications.notify(other.getId(), actor,
                status == Deal.Status.DECLINED ? NotificationType.DEAL_DECLINED : NotificationType.DEAL_CANCELLED,
                d.getListing().getSet().getName(), "/market/deals");
    }

    private Deal deal(Long id, User me) {
        return deals.findById(id)
                .filter(d -> d.getBuyer().getId().equals(me.getId()) || d.getSeller().getId().equals(me.getId()))
                .orElseThrow(() -> new NotFoundException("error.dealNotFound"));
    }

    private static void requireSeller(Deal d, User me) {
        if (!d.getSeller().getId().equals(me.getId())) throw new NotFoundException("error.dealNotFound");
    }

    private Listing own(Long id, User me) {
        var l = listings.findById(id).orElseThrow(() -> new NotFoundException("error.listingNotFound"));
        if (!l.getSeller().getId().equals(me.getId()) && me.getRole() != Role.ADMIN) throw new NotFoundException("error.listingNotFound");
        return l;
    }

    private ListingView view(Listing l, User viewer, SellerStats stats, long commentCount) {
        var set = l.getSet();
        return new ListingView(l.getId(), SetCard.of(set, Year.now().getValue()), CollectorRef.of(l.getSeller()), stats,
                l.getCondition(), l.getKind(), l.getPrice(), set.getPrice(), l.getWants(), l.getDescription(), l.getLocation(),
                l.getImage(), l.getStatus(), viewer != null && viewer.getId().equals(l.getSeller().getId()), commentCount,
                l.getCreatedAt());
    }

    private static DealView dealView(Deal d, User me) {
        var set = d.getListing().getSet();
        return new DealView(d.getId(), d.getListing().getId(), set.getName(), set.getSlug(),
                d.getListing().getImage() != null ? null : set.getImageUrl(),
                CollectorRef.of(d.getBuyer()), CollectorRef.of(d.getSeller()), d.getSeller().getId().equals(me.getId()),
                d.getType(), d.getPrice(), d.getMessage(), d.getStatus(), d.getRating(), d.getReview(), d.getCreatedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }

    private static <E extends Enum<E>> Optional<E> parse(Class<E> type, String value) {
        if (value == null || value.isBlank()) return Optional.empty();
        try {
            return Optional.of(Enum.valueOf(type, value.toUpperCase(Locale.ROOT)));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
