package com.lego.store.seo;

import com.lego.store.catalog.LegoSetRepository;
import com.lego.store.catalog.ThemeRepository;
import com.lego.store.config.AppProperties;
import com.lego.store.market.ListingRepository;
import com.lego.store.moc.MocRepository;
import com.lego.store.user.UserRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

/** sitemap.xml for search engines; nginx serves it at /sitemap.xml. Every page is listed in all four languages. */
@RestController
@RequestMapping("/seo")
@RequiredArgsConstructor
@Tag(name = "SEO")
public class SitemapController {

    static final List<String> LANGS = List.of("en", "sk", "cs", "ru");

    private final AppProperties props;
    private final LegoSetRepository sets;
    private final ThemeRepository themes;
    private final MocRepository mocs;
    private final ListingRepository listings;
    private final UserRepository users;

    /** Served as /robots.txt by the frontend's web server (nginx.conf). */
    @GetMapping(value = "/robots.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> robots() {
        var base = props.frontendUrl().replaceAll("/+$", "");
        var body = String.join("\n",
                "User-agent: *",
                "Disallow: /account",
                "Disallow: /checkout",
                "Disallow: /orders/",
                "Disallow: /messages",
                "Disallow: /admin",
                "Disallow: /market/sell",
                "Disallow: /market/deals",
                "Disallow: /mocs/new",
                "",
                "Sitemap: " + base + "/sitemap.xml",
                "");
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic()).body(body);
    }

    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    @Transactional(readOnly = true)
    public ResponseEntity<String> sitemap() {
        var base = props.frontendUrl().replaceAll("/+$", "");
        var xml = new StringBuilder("""
                <?xml version="1.0" encoding="UTF-8"?>
                <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
                """);
        for (var path : List.of("/", "/catalog", "/themes", "/community", "/mocs", "/market", "/gift")) {
            url(xml, base, path, null, path.equals("/") ? "1.0" : "0.8");
        }
        themes.findAll().forEach(t -> url(xml, base, "/catalog?theme=" + t.getSlug(), null, "0.6"));
        sets.findAll().forEach(s -> url(xml, base, "/sets/" + s.getSlug(), s.getCreatedAt(), "0.9"));
        mocs.sitemap().forEach(r -> url(xml, base, "/mocs/" + r[0], (Instant) r[1], "0.6"));
        listings.sitemap().forEach(r -> url(xml, base, "/market/" + r[0], (Instant) r[1], "0.5"));
        users.findAll().stream().filter(u -> u.getHandle() != null && !u.isBlocked())
                .forEach(u -> url(xml, base, "/u/" + u.getHandle(), null, "0.4"));
        xml.append("</urlset>\n");
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic()).body(xml.toString());
    }

    private static void url(StringBuilder xml, String base, String path, Instant modified, String priority) {
        xml.append("  <url>\n    <loc>").append(escape(base + path)).append("</loc>\n");
        if (modified != null) xml.append("    <lastmod>").append(LocalDate.ofInstant(modified, ZoneOffset.UTC)).append("</lastmod>\n");
        xml.append("    <priority>").append(priority).append("</priority>\n");
        for (var lang : LANGS) {
            var sep = path.contains("?") ? "&" : "?";
            xml.append("    <xhtml:link rel=\"alternate\" hreflang=\"").append(lang).append("\" href=\"")
                    .append(escape(base + path + sep + "lang=" + lang)).append("\"/>\n");
        }
        xml.append("    <xhtml:link rel=\"alternate\" hreflang=\"x-default\" href=\"").append(escape(base + path)).append("\"/>\n");
        xml.append("  </url>\n");
    }

    private static String escape(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
