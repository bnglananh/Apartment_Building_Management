package vn.khuongviet.apartment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import vn.khuongviet.apartment.domain.enums.ApartmentStatus;
import vn.khuongviet.apartment.domain.enums.RoleName;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

public final class PropertyDtos {
    private PropertyDtos() {}

    public record BuildingRequest(@NotBlank String code, @NotBlank String name, int totalFloors, String address) {}
    public record BuildingDto(Long id, String code, String name, int totalFloors, String address) {}

    public record ApartmentRequest(
            @NotBlank String code,
            @NotNull Long buildingId,
            int floorNumber,
            @NotNull BigDecimal area,
            int bedrooms,
            ApartmentStatus status
    ) {}

    public record ApartmentDto(
            Long id, String code, Long buildingId, String buildingCode, String buildingName,
            int floorNumber, BigDecimal area, int bedrooms, ApartmentStatus status,
            String householdHeadName, int residentCount
    ) {}

    public record ResidentRequest(
            @NotNull Long apartmentId,
            @NotBlank String fullName,
            LocalDate dateOfBirth,
            String gender,
            String idNumber,
            String phone,
            String email,
            String relation,
            boolean householdHead,
            LocalDate moveInDate
    ) {}

    public record ResidentDto(
            Long id, Long apartmentId, String apartmentCode, String fullName, LocalDate dateOfBirth,
            String gender, String idNumber, String phone, String email, String relation,
            boolean householdHead, LocalDate moveInDate
    ) {}

    public record CreateUserRequest(
            @NotBlank String username,
            @NotBlank String password,
            @NotBlank String fullName,
            String phone,
            String email,
            Long apartmentId,
            Long residentId,
            @NotNull Set<RoleName> roles
    ) {}

    public record UpdateUserRequest(
            String fullName,
            String phone,
            String email,
            Long apartmentId,
            Set<RoleName> roles,
            Boolean enabled
    ) {}

    public record UserDto(
            Long id, String username, String fullName, String phone, String email,
            Long apartmentId, String apartmentCode, boolean enabled, Set<RoleName> roles
    ) {}
}
