package com.lego.store.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Supported languages: English (default), Slovak, Czech, Russian. Picked from Accept-Language. */
@Configuration
public class LocaleConfig {

    public static final List<Locale> SUPPORTED = List.of(Locale.ENGLISH, Locale.of("sk"), Locale.of("cs"), Locale.of("ru"));

    @Bean
    LocaleResolver localeResolver() {
        var resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(SUPPORTED);
        resolver.setDefaultLocale(Locale.ENGLISH);
        return resolver;
    }

    /** Picks the translation for the current request language, falling back to the English text. */
    public static String localized(String english, Map<String, String> translations) {
        if (translations == null || translations.isEmpty()) return english;
        String lang = LocaleContextHolder.getLocale().getLanguage();
        return translations.getOrDefault(lang, english);
    }
}
