package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.AuthDtos.*;
import vn.khuongviet.apartment.service.AuthService;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @GetMapping("/me")
    public LoginResponse me() {
        return authService.me();
    }

    @PutMapping("/profile")
    public LoginResponse updateProfile(@RequestBody UpdateProfileRequest req) {
        return authService.updateProfile(req);
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(req);
        return Map.of("message", "Đổi mật khẩu thành công");
    }
}
