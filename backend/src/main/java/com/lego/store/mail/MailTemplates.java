package com.lego.store.mail;

import com.lego.store.config.AppProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Currency;
import java.util.List;
import java.util.Locale;

/** Small, dependency-free HTML email layout in the shop's colours. Texts come from messages*.properties. */
@Component
@RequiredArgsConstructor
public class MailTemplates {

    private final MessageSource messages;
    private final AppProperties props;

    public record Row(String label, String value) {}

    public record Mail(String subject, String html) {}

    public String t(String lang, String key, Object... args) {
        return messages.getMessage(key, args, key, locale(lang));
    }

    public String money(String lang, BigDecimal amount) {
        var format = NumberFormat.getCurrencyInstance(switch (lang) {
            case "sk" -> Locale.forLanguageTag("sk-SK");
            case "cs" -> Locale.forLanguageTag("cs-CZ");
            case "ru" -> Locale.forLanguageTag("ru-RU");
            default -> Locale.forLanguageTag("en-IE");
        });
        format.setCurrency(Currency.getInstance(props.shop().currency()));
        return format.format(amount);
    }

    public String link(String path) {
        return props.frontendUrl().replaceAll("/+$", "") + path;
    }

    public Mail render(String lang, String subject, String name, List<String> paragraphs, List<Row> rows,
                       String ctaLabel, String ctaUrl, String note) {
        var html = new StringBuilder();
        html.append("""
                <!doctype html><html lang="%s"><body style="margin:0;background:#f6f3ea;font-family:Arial,Helvetica,sans-serif;color:#15130f">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:3px solid #15130f;border-radius:18px;overflow:hidden">
                <tr><td style="background:#ffd500;padding:20px 28px;border-bottom:3px solid #15130f;font-size:22px;font-weight:800">
                <span style="display:inline-block;width:14px;height:14px;background:#e3000b;border-radius:3px;margin-right:8px"></span>BrickHouse</td></tr>
                <tr><td style="padding:28px">
                """.formatted(lang));
        html.append("<h1 style=\"font-size:22px;margin:0 0 16px\">").append(esc(subject)).append("</h1>");
        html.append(p(t(lang, "mail.greeting", name)));
        paragraphs.forEach(text -> html.append(p(text)));
        if (!rows.isEmpty()) {
            html.append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:16px 0;border-top:2px dashed #e5e0d2\">");
            for (var row : rows) {
                html.append("<tr><td style=\"padding:8px 0;border-bottom:2px dashed #e5e0d2\">").append(esc(row.label()))
                        .append("</td><td align=\"right\" style=\"padding:8px 0;border-bottom:2px dashed #e5e0d2;font-weight:700\">")
                        .append(esc(row.value())).append("</td></tr>");
            }
            html.append("</table>");
        }
        if (ctaUrl != null) {
            html.append("<p style=\"margin:24px 0\"><a href=\"").append(esc(ctaUrl))
                    .append("\" style=\"display:inline-block;background:#e3000b;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:12px;border:3px solid #15130f\">")
                    .append(esc(ctaLabel)).append("</a></p>");
        }
        if (note != null) html.append("<p style=\"font-size:13px;color:#6b665a\">").append(esc(note)).append("</p>");
        html.append("</td></tr><tr><td style=\"padding:16px 28px;background:#15130f;color:#c9c3b3;font-size:12px\">")
                .append(esc(t(lang, "mail.footer")))
                .append("</td></tr></table></td></tr></table></body></html>");
        return new Mail(subject, html.toString());
    }

    private static String p(String text) {
        return "<p style=\"font-size:15px;line-height:1.55;margin:0 0 12px\">" + esc(text) + "</p>";
    }

    private static String esc(String s) {
        return s == null ? "" : HtmlUtils.htmlEscape(s);
    }

    private static Locale locale(String lang) {
        return Locale.of(lang == null ? "en" : lang);
    }
}
