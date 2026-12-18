package com.lego.store.social;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.common.PageResponse;
import com.lego.store.order.OrderRepository;
import com.lego.store.order.OrderStatus;
import com.lego.store.order.OrderStatusChanged;
import com.lego.store.social.SocialDtos.*;
import com.lego.store.user.Role;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Year;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SocialService {

    private final UserRepository users;
    private final FollowRepository follows;
    private final CollectionRepository collection;
    private final PostRepository posts;
    private final PostLikeRepository likes;
    private final LegoSetRepository sets;
    private final OrderRepository orders;
    private final ImageStorage images;
    private final com.lego.store.chat.CommentRepository comments;
    private final com.lego.store.notify.NotificationService notifications;

    // ---- profiles ---------------------------------------------------------

    @Transactional(readOnly = true)
    public CollectorProfile profile(String handle, User viewer) {
        var user = byHandle(handle);
        Long id = user.getId();
        boolean me = viewer != null && viewer.getId().equals(id);
        return new CollectorProfile(CollectorRef.of(user), user.getBio(), user.getCreatedAt(),
                follows.countByFolloweeId(id), follows.countByFollowerId(id),
                collection.countByUserId(id), collection.piecesOf(id),
                posts.countByAuthorId(id), posts.likesOf(id),
                viewer != null && !me && follows.existsByFollowerIdAndFolloweeId(viewer.getId(), id), me);
    }

    @Transactional(readOnly = true)
    public CollectionView collectionOf(String handle) {
        var user = byHandle(handle);
        int year = Year.now().getValue();
        var items = collection.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(c -> SetCard.of(c.getSet(), year)).toList();
        return new CollectionView(items, collection.piecesOf(user.getId()));
    }

    @Transactional(readOnly = true)
    public List<TopCollector> top(int limit) {
        var rows = collection.topCollectors(PageRequest.of(0, Math.clamp(limit, 1, 24)));
        var ids = rows.stream().map(r -> (Long) r[0]).toList();
        var byId = users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, Function.identity()));
        return rows.stream()
                .filter(r -> byId.containsKey((Long) r[0]))
                .map(r -> {
                    var u = byId.get((Long) r[0]);
                    return new TopCollector(CollectorRef.of(u), (Long) r[1], follows.countByFolloweeId(u.getId()));
                })
                .toList();
    }

    // ---- follows ----------------------------------------------------------

    @Transactional
    public FollowResult follow(String handle, User viewer, boolean on) {
        var target = byHandle(handle);
        if (target.getId().equals(viewer.getId())) throw new BusinessException("error.followSelf");
        var existing = follows.findByFollowerIdAndFolloweeId(viewer.getId(), target.getId());
        if (on && existing.isEmpty()) {
            follows.save(Follow.builder().follower(users.getReferenceById(viewer.getId())).followee(target).build());
            notifications.notify(target.getId(), viewer, com.lego.store.notify.NotificationType.FOLLOW, null, "/u/" + viewer.getHandle());
        } else if (!on) {
            existing.ifPresent(follows::delete);
        }
        follows.flush();
        return new FollowResult(follows.countByFolloweeId(target.getId()), on);
    }

    // ---- collection -------------------------------------------------------

    @Transactional(readOnly = true)
    public List<Long> myCollectionIds(User user) {
        return collection.setIdsOf(user.getId());
    }

    @Transactional
    public List<Long> setOwned(Long setId, User user, boolean owned) {
        var existing = collection.findByUserIdAndSetId(user.getId(), setId);
        if (owned && existing.isEmpty()) {
            var set = sets.findById(setId).orElseThrow(() -> new NotFoundException("error.setNotFound"));
            collection.save(CollectionItem.builder().user(users.getReferenceById(user.getId())).set(set)
                    .source(CollectionItem.Source.MANUAL).build());
        } else if (!owned) {
            existing.ifPresent(collection::delete);
        }
        collection.flush();
        return myCollectionIds(user);
    }

    /** Bought sets land in the buyer's collection automatically. */
    @EventListener
    public void onOrderPaid(OrderStatusChanged event) {
        if (event.status() != OrderStatus.PAID) return;
        orders.findById(event.orderId()).ifPresent(order -> order.getItems().forEach(item -> {
            if (item.getSet() != null && !collection.existsByUserIdAndSetId(order.getCustomer().getId(), item.getSet().getId())) {
                collection.save(CollectionItem.builder().user(order.getCustomer()).set(item.getSet())
                        .source(CollectionItem.Source.PURCHASE).build());
            }
        }));
    }

    // ---- posts ------------------------------------------------------------

    @Transactional(readOnly = true)
    public PageResponse<PostView> feed(String scope, String setSlug, String handle, int page, int size, User viewer) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 30));
        Page<Post> result;
        if (handle != null && !handle.isBlank()) {
            result = posts.findByAuthorIdOrderByCreatedAtDesc(byHandle(handle).getId(), pageable);
        } else if (setSlug != null && !setSlug.isBlank()) {
            result = posts.findBySetSlugOrderByCreatedAtDesc(setSlug, pageable);
        } else if ("following".equals(scope) && viewer != null) {
            var ids = new ArrayList<>(follows.followeeIds(viewer.getId()));
            ids.add(viewer.getId());
            result = posts.findByAuthorIdInOrderByCreatedAtDesc(ids, pageable);
        } else {
            result = posts.findAllByOrderByCreatedAtDesc(pageable);
        }
        Set<Long> liked = viewer == null || result.isEmpty() ? Set.of()
                : likes.likedAmong(viewer.getId(), result.getContent().stream().map(Post::getId).toList());
        Map<Long, Long> counts = result.isEmpty() ? Map.of() : comments.countsFor(com.lego.store.chat.Comment.Target.POST,
                        result.getContent().stream().map(Post::getId).toList()).stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        return PageResponse.of(result, p -> view(p, viewer, liked.contains(p.getId()), counts.getOrDefault(p.getId(), 0L)));
    }

    @Transactional
    public PostView create(MultipartFile image, String caption, Long setId, User author) {
        if (caption != null && caption.length() > 500) throw new BusinessException("validation.caption");
        var set = setId == null ? null : sets.findById(setId).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        String name = images.store(image);
        var post = posts.save(Post.builder()
                .author(users.getReferenceById(author.getId()))
                .set(set)
                .caption(caption == null || caption.isBlank() ? null : caption.trim())
                .image(name)
                .build());
        post.setAuthor(users.findById(author.getId()).orElseThrow());
        return view(post, author, false, 0);
    }

    @Transactional
    public void delete(Long postId, User user) {
        var post = posts.findById(postId).orElseThrow(() -> new NotFoundException("error.postNotFound"));
        if (!post.getAuthor().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new NotFoundException("error.postNotFound");
        }
        likes.deleteByPostId(postId);
        comments.deleteByTarget(com.lego.store.chat.Comment.Target.POST, postId);
        posts.delete(post);
        images.delete(post.getImage());
    }

    @Transactional
    public LikeResult like(Long postId, User user, boolean on) {
        var post = posts.findById(postId).orElseThrow(() -> new NotFoundException("error.postNotFound"));
        var existing = likes.findByPostIdAndUserId(postId, user.getId());
        if (on && existing.isEmpty()) {
            likes.save(PostLike.builder().post(post).user(users.getReferenceById(user.getId())).build());
            post.setLikeCount(post.getLikeCount() + 1);
            notifications.notify(post.getAuthor().getId(), user, com.lego.store.notify.NotificationType.LIKE, post.getCaption(),
                    "/u/" + post.getAuthor().getHandle() + "?post=" + post.getId());
        } else if (!on && existing.isPresent()) {
            likes.delete(existing.get());
            post.setLikeCount(Math.max(0, post.getLikeCount() - 1));
        }
        return new LikeResult(post.getLikeCount(), on);
    }

    private PostView view(Post p, User viewer, boolean liked, long commentCount) {
        return new PostView(p.getId(), CollectorRef.of(p.getAuthor()), SetRef.of(p.getSet()), p.getCaption(), p.getImage(),
                p.getLikeCount(), commentCount, liked, viewer != null && viewer.getId().equals(p.getAuthor().getId()), p.getCreatedAt());
    }

    private User byHandle(String handle) {
        return users.findByHandleIgnoreCase(handle).orElseThrow(() -> new NotFoundException("error.collectorNotFound"));
    }
}
