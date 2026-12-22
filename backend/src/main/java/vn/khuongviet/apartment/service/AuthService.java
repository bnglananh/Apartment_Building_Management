package vn.khuongviet.apartment.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.dto.AuthDtos.*;
import vn.khuongviet.apartment.repository.UserRepository;
import vn.khuongviet.apartment.security.JwtService;
import vn.khuongviet.apartment.security.UserPrincipal;

import java.util.stream.Collectors;

@Service
@Transactional
public class AuthService {
    private final AuthenticationManager authManager;
    private final JwtService jwtService;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUserService currentUserService;

    public AuthService(AuthenticationManager authManager, JwtService jwtService, UserRepository userRepo,
                       PasswordEncoder passwordEncoder, CurrentUserService currentUserService) {
        this.authManager = authManager;
        this.jwtService = jwtService;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.currentUserService = currentUserService;
    }

    public LoginResponse login(LoginRequest req) {
        authManager.authenticate(new UsernamePasswordAuthenticationToken(req.username(), req.password()));
        User user = userRepo.findByUsername(req.username())
                .orElseThrow(() -> ApiException.unauthorized("Sai tài khoản hoặc mật khẩu"));
        if (!user.isEnabled()) {
            throw ApiException.forbidden("Tài khoản đã bị khóa");
        }
        String token = jwtService.generateToken(new UserPrincipal(user));
        return toLoginResponse(token, user);
    }

    @Transactional(readOnly = true)
    public LoginResponse me() {
        User user = currentUserService.requireUser();
        return toLoginResponse(null, user);
    }

    public void changePassword(ChangePasswordRequest req) {
        User user = currentUserService.requireUser();
        if (!passwordEncoder.matches(req.oldPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Mật khẩu hiện tại không đúng");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepo.save(user);
    }

    public LoginResponse updateProfile(UpdateProfileRequest req) {
        User user = currentUserService.requireUser();
        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.phone() != null) user.setPhone(req.phone().trim());
        if (req.email() != null) user.setEmail(req.email().trim());
        if (req.avatarUrl() != null) user.setAvatarUrl(req.avatarUrl().trim());
        userRepo.save(user);
        return toLoginResponse(null, user);
    }

    private LoginResponse toLoginResponse(String token, User user) {
        return new LoginResponse(
                token,
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getRoles().stream().map(Enum::name).collect(Collectors.toSet()),
                user.getApartment() != null ? user.getApartment().getId() : null,
                user.getApartment() != null ? user.getApartment().getCode() : null,
                currentUserService.isHouseholdHead(user),
                user.getPhone(),
                user.getEmail()
        );
    }
}
