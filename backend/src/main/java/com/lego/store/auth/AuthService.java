package com.lego.store.auth;

import com.lego.store.auth.AuthDtos.*;
import com.lego.store.common.BusinessException;
import com.lego.store.config.AppProperties;
import com.lego.store.config.LocaleConfig;
import com.lego.store.points.PointsReason;
import com.lego.store.points.PointsService;
import com.lego.store.user.Handles;
import org.springframework.context.ApplicationEventPublisher;
import com.lego.store.security.JwtService;
import com.lego.store.user.Role;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final Handles handles;
    private final PointsService points;
    private final AppProperties props;
    private final ApplicationEventPublisher events;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (users.existsByEmailIgnoreCase(req.email())) {
            throw new BusinessException("error.emailTaken");
        }
        var user = users.save(User.builder()
                .email(req.email().trim().toLowerCase())
                .password(encoder.encode(req.password()))
                .firstName(req.firstName().trim())
                .lastName(req.lastName() == null ? null : req.lastName().trim())
                .role(Role.USER)
                .handle(handles.generate(req.firstName(), req.email()))
                .avatarColor(Handles.randomColor())
                .lang(LocaleConfig.currentLanguage())
                .build());
        points.add(user, props.loyalty().welcomeBonus(), PointsReason.WELCOME, null);
        events.publishEvent(new UserRegistered(user.getId()));
        return new AuthResponse(jwt.generate(user), UserView.of(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        var user = users.findByEmailIgnoreCase(req.email().trim())
                .filter(u -> encoder.matches(req.password(), u.getPassword()))
                .orElseThrow(() -> new BadCredentialsException("bad credentials"));
        if (user.isBlocked()) throw new BusinessException("error.accountBlocked");
        return new AuthResponse(jwt.generate(user), UserView.of(user));
    }
}
