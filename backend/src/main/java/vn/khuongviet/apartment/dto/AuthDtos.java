package vn.khuongviet.apartment.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.Set;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record LoginResponse(
            String token,
            Long userId,
            String username,
            String fullName,
            Set<String> roles,
            Long apartmentId,
            String apartmentCode,
            boolean householdHead,
            String phone,
            String email
    ) {}

    public record ChangePasswordRequest(@NotBlank String oldPassword, @NotBlank String newPassword) {}

    public record UpdateProfileRequest(String fullName, String phone, String email, String avatarUrl) {}
}
