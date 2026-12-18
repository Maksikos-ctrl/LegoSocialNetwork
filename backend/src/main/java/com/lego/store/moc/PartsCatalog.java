package com.lego.store.moc;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Turns a pasted parts list into rows. Accepts the Rebrickable / BrickLink CSV export
 * ({@code Part,Color,Quantity}) and a simple "3001 Red 4" form, one part per line.
 * Knows names and prices of common parts; the rest get a generic name and an estimated price.
 */
public final class PartsCatalog {
    private PartsCatalog() {}

    public record Row(String partNumber, String name, String color, String colorHex, int quantity, BigDecimal unitPrice) {}

    public static final int MAX_LINES = 400;

    private static final Map<String, String> COLORS = new LinkedHashMap<>();
    static {
        String[][] c = {
                {"Black", "#05131D"}, {"White", "#FFFFFF"}, {"Red", "#C91A09"}, {"Dark Red", "#720E0F"},
                {"Blue", "#0055BF"}, {"Dark Blue", "#0A3463"}, {"Medium Blue", "#5A93DB"}, {"Dark Azure", "#078BC9"},
                {"Yellow", "#F2CD37"}, {"Bright Light Orange", "#F8BB3D"}, {"Orange", "#FE8A18"},
                {"Green", "#237841"}, {"Dark Green", "#184632"}, {"Bright Green", "#4B9F4A"}, {"Lime", "#BBE90B"},
                {"Sand Green", "#A0BCAC"}, {"Olive Green", "#9B9A5A"},
                {"Tan", "#E4CD9E"}, {"Dark Tan", "#958A73"}, {"Reddish Brown", "#582A12"}, {"Dark Brown", "#352100"},
                {"Light Bluish Gray", "#A0A5A9"}, {"Dark Bluish Gray", "#6C6E68"}, {"Pearl Gold", "#AA7F2E"},
                {"Flat Silver", "#898788"}, {"Trans-Clear", "#FCFCFC"}, {"Trans-Light Blue", "#AEEFEC"},
                {"Trans-Red", "#C91A09"}, {"Trans-Yellow", "#F5CD2F"}, {"Trans-Green", "#84B68D"},
                {"Pink", "#FC97AC"}, {"Bright Pink", "#E4ADC8"}, {"Dark Pink", "#C870A0"}, {"Magenta", "#923978"}, {"Lavender", "#E1D5ED"},
                {"Medium Lavender", "#AC78BA"}, {"Dark Purple", "#3F3691"}, {"Nougat", "#D09168"},
                {"Medium Nougat", "#AA7D55"}, {"Light Nougat", "#F6D7B3"}, {"Coral", "#FF698F"},
        };
        for (var row : c) COLORS.put(row[0].toLowerCase(Locale.ROOT), row[1]);
    }

    /** Common part numbers: name and our price in euro. */
    private static final Map<String, Object[]> PARTS = new HashMap<>();
    static {
        Object[][] p = {
                {"3001", "Brick 2 x 4", "0.18"}, {"3002", "Brick 2 x 3", "0.15"}, {"3003", "Brick 2 x 2", "0.12"},
                {"3004", "Brick 1 x 2", "0.08"}, {"3005", "Brick 1 x 1", "0.06"}, {"3009", "Brick 1 x 6", "0.14"},
                {"3010", "Brick 1 x 4", "0.10"}, {"3008", "Brick 1 x 8", "0.18"}, {"3622", "Brick 1 x 3", "0.09"},
                {"3020", "Plate 2 x 4", "0.10"}, {"3021", "Plate 2 x 3", "0.09"}, {"3022", "Plate 2 x 2", "0.07"},
                {"3023", "Plate 1 x 2", "0.05"}, {"3024", "Plate 1 x 1", "0.04"}, {"3623", "Plate 1 x 3", "0.05"},
                {"3710", "Plate 1 x 4", "0.06"}, {"3666", "Plate 1 x 6", "0.08"}, {"3460", "Plate 1 x 8", "0.10"},
                {"3032", "Plate 4 x 6", "0.25"}, {"3035", "Plate 4 x 8", "0.30"}, {"3958", "Plate 6 x 6", "0.35"},
                {"3036", "Plate 6 x 8", "0.40"}, {"3068b", "Tile 2 x 2", "0.08"}, {"3069b", "Tile 1 x 2", "0.06"},
                {"3070b", "Tile 1 x 1", "0.05"}, {"2431", "Tile 1 x 4", "0.08"}, {"87079", "Tile 2 x 4", "0.14"},
                {"3062b", "Brick, Round 1 x 1", "0.06"}, {"4073", "Plate, Round 1 x 1", "0.04"},
                {"3039", "Slope 45 2 x 2", "0.10"}, {"3040", "Slope 45 2 x 1", "0.08"}, {"3794", "Plate 1 x 2 with 1 Stud (Jumper)", "0.06"},
                {"2412b", "Tile 1 x 2 Grille", "0.07"}, {"3941", "Brick, Round 2 x 2", "0.12"}, {"4032", "Plate, Round 2 x 2", "0.07"},
                {"60481", "Slope 65 2 x 1 x 2", "0.10"}, {"3045", "Slope 45 2 x 2 Double Convex", "0.14"},
                {"32523", "Technic, Liftarm 1 x 3", "0.08"}, {"32524", "Technic, Liftarm 1 x 7", "0.14"},
                {"32278", "Technic, Liftarm 1 x 15", "0.25"}, {"2780", "Technic Pin with Friction", "0.03"},
                {"6558", "Technic Pin Long with Friction", "0.04"}, {"3749", "Technic Axle Pin", "0.04"},
                {"3705", "Technic Axle 4", "0.06"}, {"3706", "Technic Axle 6", "0.08"}, {"3741", "Plant Stem", "0.08"},
                {"3742", "Plant Flower", "0.05"}, {"98138", "Tile, Round 1 x 1", "0.05"}, {"30374", "Bar 4L (Lightsaber Blade)", "0.06"},
                {"3062", "Brick, Round 1 x 1", "0.06"}, {"3068", "Tile 2 x 2", "0.08"}, {"3069", "Tile 1 x 2", "0.06"},
                {"3070", "Tile 1 x 1", "0.05"}, {"3829", "Steering Wheel", "0.20"}, {"4865", "Panel 1 x 2 x 1", "0.10"},
                {"60592", "Window 1 x 2 x 2", "0.18"}, {"60593", "Window 1 x 2 x 3", "0.20"}, {"60601", "Glass for Window 1 x 2 x 2", "0.08"},
                {"3185", "Fence 1 x 4 x 2", "0.12"}, {"6141", "Plate, Round 1 x 1", "0.04"}, {"2357", "Brick 2 x 2 Corner", "0.10"},
        };
        for (var row : p) PARTS.put(((String) row[0]).toLowerCase(Locale.ROOT), new Object[]{row[1], new BigDecimal((String) row[2])});
    }

    public static Map<String, String> colors() {
        return Collections.unmodifiableMap(COLORS);
    }

    /**
     * Parses the list. Blank lines, a CSV header and duplicate part/colour pairs are handled; any other
     * unreadable line is reported by its 1-based number.
     */
    public static List<Row> parse(String text) {
        if (text == null || text.isBlank()) throw new PartsException(0);
        var merged = new LinkedHashMap<String, Row>();
        var lines = text.strip().split("\\R");
        if (lines.length > MAX_LINES) throw new PartsException(MAX_LINES + 1);
        for (int i = 0; i < lines.length; i++) {
            var line = lines[i].strip();
            if (line.isEmpty() || line.startsWith("#") || line.toLowerCase(Locale.ROOT).startsWith("part")) continue;
            var row = parseLine(line).orElseThrow(new LineError(i + 1));
            var key = row.partNumber() + "|" + row.color();
            merged.merge(key, row, (a, b) -> new Row(a.partNumber(), a.name(), a.color(), a.colorHex(),
                    Math.min(a.quantity() + b.quantity(), 9999), a.unitPrice()));
        }
        if (merged.isEmpty()) throw new PartsException(0);
        return List.copyOf(merged.values());
    }

    private static Optional<Row> parseLine(String line) {
        String part, color;
        int qty;
        if (line.contains(",") || line.contains(";") || line.contains("\t")) {
            var cells = line.split("\\s*[,;\\t]\\s*");
            if (cells.length < 3) return Optional.empty();
            part = cells[0];
            color = cells[1];
            var q = parseQty(cells[2]);
            if (q.isEmpty()) return Optional.empty();
            qty = q.get();
        } else {
            // 3001 Dark Bluish Gray 4  /  4x 3001 Red
            var words = new ArrayList<>(List.of(line.split("\\s+")));
            if (words.size() < 3) return Optional.empty();
            var first = parseQty(words.getFirst().replaceAll("[xX×]$", ""));
            var last = parseQty(words.getLast().replaceAll("^[xX×]", ""));
            if (last.isPresent()) {
                qty = last.get();
                words.removeLast();
            } else if (first.isPresent() && words.getFirst().matches("\\d+[xX×]")) {
                qty = first.get();
                words.removeFirst();
            } else {
                return Optional.empty();
            }
            part = words.removeFirst();
            color = String.join(" ", words);
        }
        part = part.strip();
        if (!part.matches("[0-9A-Za-z][0-9A-Za-z.-]{0,19}") || color.isBlank() || qty < 1 || qty > 9999) return Optional.empty();
        var hex = colorHex(color);
        var colorName = COLORS.containsKey(color.strip().toLowerCase(Locale.ROOT)) ? titleCase(color.strip()) : color.strip();
        if (colorName.length() > 40) colorName = colorName.substring(0, 40);
        var known = PARTS.get(part.toLowerCase(Locale.ROOT));
        String name = known != null ? (String) known[0] : "Part " + part;
        BigDecimal price = known != null ? (BigDecimal) known[1] : estimate(part);
        return Optional.of(new Row(part, name, colorName, hex, qty, price));
    }

    private static Optional<Integer> parseQty(String s) {
        try {
            return Optional.of(Integer.parseInt(s.strip()));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }

    public static String colorHex(String color) {
        return COLORS.getOrDefault(color.strip().toLowerCase(Locale.ROOT), "#9BA19D");
    }

    /** Stable estimate between €0.05 and €0.39 for parts we don't list. */
    static BigDecimal estimate(String part) {
        int cents = 5 + Math.floorMod(part.toLowerCase(Locale.ROOT).hashCode(), 35);
        return BigDecimal.valueOf(cents).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    private static String titleCase(String s) {
        var out = new StringBuilder();
        for (var w : s.toLowerCase(Locale.ROOT).split(" ")) {
            if (!out.isEmpty()) out.append(' ');
            out.append(w.isEmpty() ? w : Character.toUpperCase(w.charAt(0)) + w.substring(1));
        }
        return out.toString().replace("Trans-clear", "Trans-Clear").replace("Trans-light", "Trans-Light")
                .replace("Trans-red", "Trans-Red").replace("Trans-yellow", "Trans-Yellow").replace("Trans-green", "Trans-Green");
    }

    /** A line could not be read: {@code line} is its number, 0 when the list is empty. */
    public static class PartsException extends RuntimeException {
        public final int line;

        PartsException(int line) {
            super("parts list line " + line);
            this.line = line;
        }
    }

    private record LineError(int line) implements java.util.function.Supplier<PartsException> {
        public PartsException get() {
            return new PartsException(line);
        }
    }
}
