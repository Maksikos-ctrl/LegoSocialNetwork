package com.lego.store.moc;

import com.lego.store.catalog.LegoSet;
import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.catalog.Slugs;
import com.lego.store.chat.Comment;
import com.lego.store.chat.CommentRepository;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.common.PageResponse;
import com.lego.store.moc.MocDtos.*;
import com.lego.store.notify.NotificationService;
import com.lego.store.notify.NotificationType;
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
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MocService {

    public static final Set<String> DIFFICULTIES = Set.of("easy", "medium", "hard");

    private final MocRepository mocs;
    private final MocLikeRepository likes;
    private final LegoSetRepository sets;
    private final UserRepository users;
    private final CommentRepository comments;
    private final ImageStorage images;
    private final NotificationService notifications;

    public record CreateMoc(String title, String description, Long baseSetId, String difficulty,
                            List<String> steps, String parts) {}

    @Transactional(readOnly = true)
    public PageResponse<MocCard> list(String q, String author, String sort, int page, int size, User viewer) {
        var order = "popular".equals(sort) ? Sort.by(Sort.Order.desc("likeCount"), Sort.Order.desc("createdAt"))
                : "pieces".equals(sort) ? Sort.by(Sort.Order.desc("pieces")) : Sort.by(Sort.Order.desc("createdAt"));
        var pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 48), order);
        var text = q == null || q.isBlank() ? "" : "%" + q.strip().toLowerCase(Locale.ROOT) + "%";
        var result = mocs.search(text, author == null ? "" : author.strip().toLowerCase(Locale.ROOT), pageable);
        var ids = result.getContent().stream().map(Moc::getId).toList();
        Set<Long> liked = viewer == null || ids.isEmpty() ? Set.of() : likes.likedAmong(viewer.getId(), ids);
        Map<Long, Long> counts = ids.isEmpty() ? Map.of() : comments.countsFor(Comment.Target.MOC, ids).stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        return PageResponse.of(result, m -> card(m, liked.contains(m.getId()), counts.getOrDefault(m.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public MocDetails details(String slug, User viewer) {
        var moc = mocs.findBySlug(slug).orElseThrow(() -> new NotFoundException("error.mocNotFound"));
        boolean liked = viewer != null && likes.findByMocIdAndUserId(moc.getId(), viewer.getId()).isPresent();
        var parts = moc.getParts().stream().map(MocService::partView).toList();
        return new MocDetails(card(moc, liked, comments.countByTargetTypeAndTargetId(Comment.Target.MOC, moc.getId())),
                moc.getDescription(), List.copyOf(moc.getSteps()), parts,
                viewer != null && viewer.getId().equals(moc.getAuthor().getId()));
    }

    @Transactional(readOnly = true)
    public List<MocCard> forSet(Long setId) {
        return mocs.findByBaseSetId(setId).stream().limit(12).map(m -> card(m, false, 0)).toList();
    }

    /** Preview of a pasted parts list, so the form can show what was understood before publishing. */
    public ParsedParts preview(String text) {
        var rows = parse(text);
        var parts = rows.stream().map(r -> new PartView(null, r.partNumber(), r.name(), r.color(), r.colorHex(), r.quantity(), r.unitPrice())).toList();
        return new ParsedParts(parts, rows.stream().mapToInt(PartsCatalog.Row::quantity).sum(), total(rows));
    }

    @Transactional
    public MocDetails create(CreateMoc req, MultipartFile image, User author) {
        var title = req.title() == null ? "" : req.title().strip();
        if (title.length() < 3 || title.length() > 120) throw new BusinessException("validation.mocTitle");
        if (req.description() != null && req.description().length() > 4000) throw new BusinessException("validation.mocDescription");
        var steps = Optional.ofNullable(req.steps()).orElse(List.of()).stream()
                .map(String::strip).filter(s -> !s.isEmpty()).toList();
        if (steps.size() > 60 || steps.stream().anyMatch(s -> s.length() > 1000)) throw new BusinessException("validation.mocSteps");
        var rows = parse(req.parts());
        LegoSet base = req.baseSetId() == null ? null
                : sets.findById(req.baseSetId()).orElseThrow(() -> new NotFoundException("error.setNotFound"));
        String file = image == null || image.isEmpty() ? null : images.store(image);
        var moc = Moc.builder()
                .author(users.findById(author.getId()).orElseThrow())
                .title(title)
                .description(req.description() == null || req.description().isBlank() ? null : req.description().strip())
                .difficulty(DIFFICULTIES.contains(req.difficulty()) ? req.difficulty() : "medium")
                .baseSet(base)
                .image(file)
                .steps(new ArrayList<>(steps))
                .pieces(rows.stream().mapToInt(PartsCatalog.Row::quantity).sum())
                .build();
        rows.forEach(r -> moc.addPart(MocPart.builder().partNumber(r.partNumber()).name(r.name()).color(r.color())
                .colorHex(r.colorHex()).quantity(r.quantity()).unitPrice(r.unitPrice()).build()));
        mocs.save(moc);
        var base_ = Slugs.of(title);
        moc.setSlug(("set".equals(base_) ? "moc" : base_.length() > 100 ? base_.substring(0, 100) : base_) + "-" + moc.getId());
        return details(moc, author);
    }

    @Transactional
    public void delete(Long id, User user) {
        var moc = mocs.findById(id).orElseThrow(() -> new NotFoundException("error.mocNotFound"));
        if (!moc.getAuthor().getId().equals(user.getId()) && user.getRole() != Role.ADMIN) {
            throw new NotFoundException("error.mocNotFound");
        }
        likes.deleteByMocId(id);
        comments.deleteByTarget(Comment.Target.MOC, id);
        mocs.delete(moc);
        if (moc.getImage() != null) images.delete(moc.getImage());
    }

    @Transactional
    public LikeResult like(Long id, User user, boolean on) {
        var moc = mocs.findById(id).orElseThrow(() -> new NotFoundException("error.mocNotFound"));
        var existing = likes.findByMocIdAndUserId(id, user.getId());
        if (on && existing.isEmpty()) {
            likes.save(MocLike.builder().moc(moc).user(users.getReferenceById(user.getId())).build());
            moc.setLikeCount(moc.getLikeCount() + 1);
            notifications.notify(moc.getAuthor().getId(), user, NotificationType.MOC_LIKE, moc.getTitle(), "/mocs/" + moc.getSlug());
        } else if (!on && existing.isPresent()) {
            likes.delete(existing.get());
            moc.setLikeCount(Math.max(0, moc.getLikeCount() - 1));
        }
        return new LikeResult(moc.getLikeCount(), on);
    }

    private MocDetails details(Moc moc, User viewer) {
        return new MocDetails(card(moc, false, 0), moc.getDescription(), List.copyOf(moc.getSteps()),
                moc.getParts().stream().map(MocService::partView).toList(), viewer != null);
    }

    private static List<PartsCatalog.Row> parse(String text) {
        try {
            return PartsCatalog.parse(text);
        } catch (PartsCatalog.PartsException e) {
            if (e.line == 0) throw new BusinessException("validation.partsEmpty");
            if (e.line > PartsCatalog.MAX_LINES) throw new BusinessException("validation.partsTooMany", PartsCatalog.MAX_LINES);
            throw new BusinessException("validation.partsLine", e.line);
        }
    }

    private static BigDecimal total(List<PartsCatalog.Row> rows) {
        return rows.stream().map(r -> r.unitPrice().multiply(BigDecimal.valueOf(r.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    static MocCard card(Moc m, boolean liked, long commentCount) {
        var base = m.getBaseSet();
        var total = m.getParts().stream().map(p -> p.getUnitPrice().multiply(BigDecimal.valueOf(p.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, java.math.RoundingMode.HALF_UP);
        // the most used colours, for the mosaic drawn when there is no photo
        var palette = m.getParts().stream()
                .collect(Collectors.groupingBy(MocPart::getColorHex, LinkedHashMap::new, Collectors.summingInt(MocPart::getQuantity)))
                .entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(6).map(Map.Entry::getKey).toList();
        return new MocCard(m.getId(), m.getSlug(), m.getTitle(), m.getImage(), CollectorRef.of(m.getAuthor()),
                base == null ? null : new BaseSetRef(base.getId(), base.getSlug(), base.getSetNumber(), base.getName(), base.getImageUrl()),
                m.getDifficulty(), m.getPieces(), m.getParts().size(), total, m.getLikeCount(), liked, commentCount,
                palette, m.getCreatedAt());
    }

    private static PartView partView(MocPart p) {
        return new PartView(p.getId(), p.getPartNumber(), p.getName(), p.getColor(), p.getColorHex(), p.getQuantity(), p.getUnitPrice());
    }
}
