package com.lego.store.account;

import com.lego.store.auth.AuthDtos.UserView;
import com.lego.store.common.BusinessException;
import com.lego.store.common.NotFoundException;
import com.lego.store.points.PointsService;
import com.lego.store.points.PointsService.PointsView;
import com.lego.store.user.User;
import com.lego.store.user.UserRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** The signed-in customer's profile, password, saved addresses and loyalty points. */
@RestController
@RequestMapping("/me")
@RequiredArgsConstructor
@Tag(name = "Account")
public class AccountController {

    private final UserRepository users;
    private final AddressRepository addresses;
    private final PasswordEncoder encoder;
    private final PointsService points;

    public record ProfileRequest(
            @NotBlank(message = "{validation.firstName}") @Size(max = 60) String firstName,
            @Size(max = 60) String lastName,
            @NotBlank(message = "{validation.handle}") @Pattern(regexp = "[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]", message = "{validation.handle}") String handle,
            @Size(max = 300, message = "{validation.bio}") String bio,
            @Pattern(regexp = "#[0-9a-fA-F]{6}") String avatarColor,
            @Pattern(regexp = "en|sk|cs|ru") String lang
    ) {}

    public record PasswordRequest(@NotBlank String currentPassword,
                                  @NotBlank @Size(min = 8, max = 100, message = "{validation.password}") String newPassword) {}

    public record AddressRequest(
            @Size(max = 40) String label,
            @NotBlank(message = "{validation.fullName}") @Size(max = 120) String fullName,
            @NotBlank(message = "{validation.phone}") @Size(max = 40) String phone,
            @NotBlank(message = "{validation.country}") @Size(max = 80) String country,
            @NotBlank(message = "{validation.city}") @Size(max = 80) String city,
            @NotBlank(message = "{validation.street}") @Size(max = 160) String street,
            @NotBlank(message = "{validation.postalCode}") @Size(max = 20) String postalCode,
            boolean preferred
    ) {}

    public record AddressView(Long id, String label, String fullName, String phone, String country, String city,
                              String street, String postalCode, boolean preferred) {
        static AddressView of(Address a) {
            return new AddressView(a.getId(), a.getLabel(), a.getFullName(), a.getPhone(), a.getCountry(), a.getCity(),
                    a.getStreet(), a.getPostalCode(), a.isPreferred());
        }
    }

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public UserView profile(@AuthenticationPrincipal User user) {
        return UserView.of(users.findById(user.getId()).orElseThrow());
    }

    @PutMapping("/profile")
    @Transactional
    public UserView updateProfile(@Valid @RequestBody ProfileRequest req, @AuthenticationPrincipal User principal) {
        var user = users.findById(principal.getId()).orElseThrow();
        var handle = req.handle().trim().toLowerCase();
        users.findByHandleIgnoreCase(handle)
                .filter(other -> !other.getId().equals(user.getId()))
                .ifPresent(other -> { throw new BusinessException("error.handleTaken"); });
        user.setFirstName(req.firstName().trim());
        user.setLastName(req.lastName() == null || req.lastName().isBlank() ? null : req.lastName().trim());
        user.setHandle(handle);
        user.setBio(req.bio() == null || req.bio().isBlank() ? null : req.bio().trim());
        if (req.avatarColor() != null) user.setAvatarColor(req.avatarColor().toLowerCase());
        if (req.lang() != null) user.setLang(req.lang());
        return UserView.of(user);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void changePassword(@Valid @RequestBody PasswordRequest req, @AuthenticationPrincipal User principal) {
        var user = users.findById(principal.getId()).orElseThrow();
        if (!encoder.matches(req.currentPassword(), user.getPassword())) {
            throw new BusinessException("error.wrongPassword");
        }
        user.setPassword(encoder.encode(req.newPassword()));
    }

    @GetMapping("/points")
    public PointsView points(@AuthenticationPrincipal User user) {
        return points.view(user);
    }

    @GetMapping("/addresses")
    @Transactional(readOnly = true)
    public List<AddressView> addresses(@AuthenticationPrincipal User user) {
        return addresses.findByUserIdOrderByPreferredDescIdDesc(user.getId()).stream().map(AddressView::of).toList();
    }

    @PostMapping("/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public List<AddressView> addAddress(@Valid @RequestBody AddressRequest req, @AuthenticationPrincipal User user) {
        var existing = addresses.findByUserIdOrderByPreferredDescIdDesc(user.getId());
        if (existing.size() >= 10) throw new BusinessException("error.tooManyAddresses");
        var address = new Address();
        address.setUser(users.getReferenceById(user.getId()));
        apply(address, req);
        address.setPreferred(req.preferred() || existing.isEmpty());
        if (address.isPreferred()) existing.forEach(a -> a.setPreferred(false));
        addresses.save(address);
        addresses.flush();
        return addresses(user);
    }

    @PutMapping("/addresses/{id}")
    @Transactional
    public List<AddressView> updateAddress(@PathVariable Long id, @Valid @RequestBody AddressRequest req,
                                           @AuthenticationPrincipal User user) {
        var address = addresses.findByIdAndUserId(id, user.getId()).orElseThrow(() -> new NotFoundException("error.addressNotFound"));
        apply(address, req);
        if (req.preferred()) {
            addresses.findByUserIdOrderByPreferredDescIdDesc(user.getId()).forEach(a -> a.setPreferred(a.getId().equals(id)));
        }
        addresses.flush();
        return addresses(user);
    }

    @DeleteMapping("/addresses/{id}")
    @Transactional
    public List<AddressView> deleteAddress(@PathVariable Long id, @AuthenticationPrincipal User user) {
        var address = addresses.findByIdAndUserId(id, user.getId()).orElseThrow(() -> new NotFoundException("error.addressNotFound"));
        boolean wasPreferred = address.isPreferred();
        addresses.delete(address);
        addresses.flush();
        if (wasPreferred) {
            addresses.findByUserIdOrderByPreferredDescIdDesc(user.getId()).stream().findFirst().ifPresent(a -> a.setPreferred(true));
            addresses.flush();
        }
        return addresses(user);
    }

    private static void apply(Address a, AddressRequest req) {
        a.setLabel(req.label() == null || req.label().isBlank() ? req.city().trim() : req.label().trim());
        a.setFullName(req.fullName().trim());
        a.setPhone(req.phone().trim());
        a.setCountry(req.country().trim());
        a.setCity(req.city().trim());
        a.setStreet(req.street().trim());
        a.setPostalCode(req.postalCode().trim());
    }
}
