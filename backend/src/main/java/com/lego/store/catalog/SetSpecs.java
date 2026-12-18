package com.lego.store.catalog;

import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.List;

final class SetSpecs {
    private SetSpecs() {}

    static Specification<LegoSet> search(String q) {
        if (q == null || q.isBlank()) return null;
        String like = "%" + q.trim().toLowerCase() + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("name")), like),
                cb.like(cb.lower(root.get("setNumber")), like),
                cb.like(cb.lower(root.join("theme", JoinType.LEFT).get("name")), like)
        );
    }

    static Specification<LegoSet> themes(List<String> slugs) {
        if (slugs == null || slugs.isEmpty()) return null;
        return (root, query, cb) -> root.join("theme").get("slug").in(slugs);
    }

    static Specification<LegoSet> priceBetween(BigDecimal min, BigDecimal max) {
        return (root, query, cb) -> {
            if (min == null && max == null) return null;
            if (min == null) return cb.lessThanOrEqualTo(root.get("price"), max);
            if (max == null) return cb.greaterThanOrEqualTo(root.get("price"), min);
            return cb.between(root.get("price"), min, max);
        };
    }

    static Specification<LegoSet> piecesBetween(Integer min, Integer max) {
        return (root, query, cb) -> {
            if (min == null && max == null) return null;
            if (min == null) return cb.lessThanOrEqualTo(root.get("pieces"), max);
            if (max == null) return cb.greaterThanOrEqualTo(root.get("pieces"), min);
            return cb.between(root.get("pieces"), min, max);
        };
    }

    static Specification<LegoSet> maxAge(Integer age) {
        if (age == null) return null;
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("ageMin"), age);
    }

    static Specification<LegoSet> onSale(Boolean onSale) {
        if (onSale == null || !onSale) return null;
        return (root, query, cb) -> cb.and(cb.isNotNull(root.get("oldPrice")),
                cb.greaterThan(root.get("oldPrice"), root.get("price")));
    }

    static Specification<LegoSet> inStock(Boolean inStock) {
        if (inStock == null || !inStock) return null;
        return (root, query, cb) -> cb.greaterThan(root.get("stock"), 0);
    }
}
