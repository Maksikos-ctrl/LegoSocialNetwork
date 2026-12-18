package com.lego.store.mail;

import com.lego.store.config.AppProperties;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/**
 * Sends HTML emails over SMTP. With MAIL_ENABLED=false (the default for local runs) the email
 * is written to the log instead, so every flow still works without a mail server.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final ObjectProvider<JavaMailSender> sender;
    private final AppProperties props;

    public void send(String to, String subject, String html) {
        var mailSender = sender.getIfAvailable();
        if (props.mail() == null || !props.mail().enabled() || mailSender == null) {
            log.info("[mail disabled] to={} subject=\"{}\"", mask(to), subject);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(props.mail().from());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Sent \"{}\" to {}", subject, mask(to));
        } catch (Exception e) {
            log.warn("Could not send \"{}\" to {}: {}", subject, mask(to), e.getMessage());
        }
    }

    private static String mask(String email) {
        int at = email.indexOf('@');
        return at <= 1 ? "***" : email.charAt(0) + "***" + email.substring(at);
    }
}
