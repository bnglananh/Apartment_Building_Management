package vn.khuongviet.apartment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import vn.khuongviet.apartment.domain.enums.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public final class ServiceDtos {
    private ServiceDtos() {}

    public record CreateRequestDto(@NotBlank String title, @NotBlank String description, @NotBlank String category, List<String> images) {}
    public record AssignRequestDto(@NotNull Long assigneeId) {}
    public record UpdateRequestStatusDto(@NotNull RequestStatus status, String staffNote) {}
    public record RateRequestDto(int rating, String feedback) {}

    public record MaintenanceRequestDto(
            Long id, Long apartmentId, String apartmentCode, String createdByName,
            String title, String description, String category, RequestStatus status,
            Long assigneeId, String assigneeName, String staffNote,
            Integer rating, String feedback, List<String> images,
            LocalDateTime createdAt, LocalDateTime completedAt
    ) {}

    public record AnnouncementRequest(
            @NotBlank String title,
            @NotBlank String content,
            @NotNull AnnouncementScope scope,
            Long buildingId,
            Integer floorNumber,
            Long apartmentId,
            boolean pinned
    ) {}

    public record AnnouncementDto(
            Long id, String title, String content, AnnouncementScope scope,
            Long buildingId, Integer floorNumber, Long apartmentId,
            String authorName, boolean pinned, LocalDateTime createdAt
    ) {}

    public record NotificationDto(
            Long id, String title, String body, String notifType, Long refId, boolean read, LocalDateTime createdAt
    ) {}

    public record VehicleRequest(
            @NotNull VehicleType vehicleType,
            @NotBlank String plateNumber,
            String brand,
            String color,
            String ownerName
    ) {}

    public record ReviewVehicleRequest(boolean approve, String cardNumber, String rejectReason) {}

    public record VehicleDto(
            Long id, Long apartmentId, String apartmentCode, VehicleType vehicleType,
            String plateNumber, String brand, String color, String ownerName,
            String cardNumber, VehicleStatus status, String rejectReason, LocalDateTime createdAt
    ) {}

    public record GuestRequest(
            @NotBlank String fullName,
            String idNumber,
            String phone,
            String plateNumber,
            @NotNull LocalDate visitDate,
            String note
    ) {}

    public record GuestDto(
            Long id, Long apartmentId, String apartmentCode, String registeredByName,
            String fullName, String idNumber, String phone, String plateNumber,
            LocalDate visitDate, String note, GuestStatus status,
            LocalDateTime checkInAt, LocalDateTime checkOutAt
    ) {}

    public record AmenityRequest(
            @NotBlank String name, String description, String location, String imageUrl,
            @NotNull LocalTime openTime, @NotNull LocalTime closeTime,
            int maxHoursPerBooking, @NotNull BigDecimal pricePerHour, boolean active
    ) {}

    public record AmenityDto(
            Long id, String name, String description, String location, String imageUrl,
            LocalTime openTime, LocalTime closeTime, int maxHoursPerBooking, BigDecimal pricePerHour, boolean active
    ) {}

    public record BookingRequest(
            @NotNull Long amenityId,
            @NotNull LocalDate bookingDate,
            @NotNull LocalTime startTime,
            @NotNull LocalTime endTime,
            String note
    ) {}

    public record BookingDto(
            Long id, Long amenityId, String amenityName, Long apartmentId, String apartmentCode,
            String userName, LocalDate bookingDate, LocalTime startTime, LocalTime endTime,
            BookingStatus status, String note
    ) {}

    public record DashboardSummaryDto(
            long totalApartments,
            long occupiedApartments,
            long totalResidents,
            BigDecimal paidRevenueCurrentPeriod,
            BigDecimal unpaidDebt,
            long openRequests,
            long pendingVehicles
    ) {}
}
