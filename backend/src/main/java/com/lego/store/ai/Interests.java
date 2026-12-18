package com.lego.store.ai;

import java.util.*;

/** Interest words in English, Slovak, Czech and Russian mapped to catalog themes, for matching without AI. */
final class Interests {
    private Interests() {}

    static final Map<String, List<String>> THEMES = new LinkedHashMap<>();
    static {
        THEMES.put("star-wars", List.of("star wars", "starwars", "jedi", "sith", "space", "spaceship", "galaxy", "vesmír", "vesmir", "космос", "звёзд", "звезд", "джедай", "lod", "ракет"));
        THEMES.put("technic", List.of("technic", "engineer", "engine", "mechanic", "gear", "motor", "car", "truck", "tractor", "auto", "stroj", "technik", "техник", "машин", "механ", "инженер", "грузов"));
        THEMES.put("speed-champions", List.of("racing", "race", "formula", "f1", "sports car", "závod", "zavod", "pretek", "гонк", "спорткар", "формула", "car", "auto", "машин"));
        THEMES.put("icons", List.of("adult", "display", "collector", "nostalg", "dospel", "dospěl", "sberat", "sběrat", "коллекц", "взросл"));
        THEMES.put("harry-potter", List.of("harry", "potter", "hogwarts", "magic", "wizard", "witch", "castle", "kúzl", "kouzl", "čaro", "caro", "хогвартс", "гарри", "магия", "волшеб", "замок", "hrad"));
        THEMES.put("marvel", List.of("marvel", "avengers", "spider", "iron man", "superhero", "hero", "superhrdin", "супергер", "мстител", "человек-паук"));
        THEMES.put("ideas", List.of("ideas", "creative", "music", "art", "kreat", "hudb", "umen", "umění", "творч", "музык", "искусств"));
        THEMES.put("city", List.of("city", "police", "fire", "train", "town", "mesto", "město", "polici", "hasič", "hasic", "vlak", "город", "полиц", "пожар", "поезд"));
        THEMES.put("ninjago", List.of("ninja", "ninjago", "dragon", "martial", "drak", "нинзя", "ниндзя", "дракон"));
        THEMES.put("architecture", List.of("architecture", "building", "travel", "city skyline", "landmark", "architekt", "cestov", "архитект", "путешеств", "здани"));
        THEMES.put("botanicals", List.of("flower", "plant", "garden", "botan", "bonsai", "kvet", "květ", "rastlin", "rostlin", "záhrad", "zahrad", "цвет", "растен", "сад", "ботан"));
        THEMES.put("disney", List.of("disney", "princess", "frozen", "mickey", "fairy", "princezn", "rozpráv", "pohád", "принцесс", "дисней", "сказк"));
        THEMES.put("friends", List.of("friends", "animal", "horse", "pet", "cafe", "zviera", "zvíř", "kôň", "kůň", "kon", "друз", "животн", "лошад", "питом"));
        THEMES.put("minecraft", List.of("minecraft", "game", "video game", "gaming", "hra", "hry", "майнкрафт", "игр"));
    }

    /** Themes the text talks about, best match first. */
    static List<String> themesIn(String text) {
        if (text == null || text.isBlank()) return List.of();
        var lower = " " + text.toLowerCase(Locale.ROOT) + " ";
        var hits = new LinkedHashMap<String, Integer>();
        THEMES.forEach((theme, words) -> {
            int n = 0;
            for (var w : words) if (lower.contains(w)) n++;
            if (n > 0) hits.put(theme, n);
        });
        return hits.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed()).map(Map.Entry::getKey).toList();
    }

    /** Plain words of the text (3+ letters), for matching set names and descriptions. */
    static Set<String> words(String text) {
        if (text == null) return Set.of();
        var out = new LinkedHashSet<String>();
        for (var w : text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+")) if (w.length() >= 3) out.add(w);
        return out;
    }
}
