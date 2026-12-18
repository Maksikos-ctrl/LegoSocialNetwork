package com.lego.store.social;

import com.lego.store.catalog.CatalogDtos.SetCard;
import com.lego.store.catalog.LegoSet;
import com.lego.store.user.User;

import java.time.Instant;
import java.util.List;

public final class SocialDtos {
    private SocialDtos() {}

    /** Public identity of a collector: never the email. */
    public record CollectorRef(String handle, String name, String avatarColor) {
        public static CollectorRef of(User u) {
            String last = u.getLastName() == null || u.getLastName().isBlank() ? "" : " " + u.getLastName().charAt(0) + ".";
            return new CollectorRef(u.getHandle(), u.getFirstName() + last, u.getAvatarColor());
        }
    }

    public record SetRef(Long id, String slug, String setNumber, String name, String imageUrl) {
        static SetRef of(LegoSet s) {
            return s == null ? null : new SetRef(s.getId(), s.getSlug(), s.getSetNumber(), s.getName(), s.getImageUrl());
        }
    }

    public record CollectorProfile(CollectorRef collector, String bio, Instant joinedAt,
                                   long followers, long following, long sets, long pieces,
                                   long posts, long likes, boolean followedByMe, boolean me) {}

    public record TopCollector(CollectorRef collector, long sets, long followers) {}

    public record PostView(Long id, CollectorRef author, SetRef set, String caption, String image,
                           int likeCount, long commentCount, boolean likedByMe, boolean mine, Instant createdAt) {}

    public record LikeResult(int likeCount, boolean likedByMe) {}

    public record FollowResult(long followers, boolean followedByMe) {}

    public record CollectionView(List<SetCard> sets, long pieces) {}
}
