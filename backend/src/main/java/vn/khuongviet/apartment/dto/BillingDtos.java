package vn.khuongviet.apartment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import vn.khuongviet.apartment.domain.enums.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class BillingDtos {
    private BillingDtos() {}

    public record FeeTypeRequest(
            @NotBlank String code,
            @NotBlank String name,
            @NotNull FeeCalcMethod calcMethod,
            @NotNull BigDecimal unitPrice,
            String unit,
            String tiers,
            VehicleType vehicleType,
            boolean active
    ) {}

    public record FeeTypeDto(
            Long id, String code, String name, FeeCalcMethod calcMethod, BigDecimal unitPrice,
            String unit, String tiers, VehicleType vehicleType, boolean active
    ) {}

    public record MeterReadingRequest(
            @NotNull Long apartmentId,
            @NotBlank String billingPeriod,
            @NotNull MeterType meterType,
            Integer oldIndex,
            int newIndex
    ) {}

    public record MeterReadingDto(
            Long id, Long apartmentId, String apartmentCode, String billingPeriod,
            MeterType meterType, int oldIndex, int newIndex, int usage
    ) {}

    public record GenerateInvoicesRequest(@NotBlank String billingPeriod) {}

    public record GenerateInvoicesResult(int created, int skipped, List<String> warnings) {}

    public record InvoiceItemDto(Long id, String feeName, String description, BigDecimal quantity, BigDecimal unitPrice, BigDecimal amount) {}

    public record InvoiceDto(
            Long id, Long apartmentId, String apartmentCode, String billingPeriod,
            BigDecimal totalAmount, InvoiceStatus status, LocalDate dueDate,
            LocalDateTime paidAt, String paymentMethod, List<InvoiceItemDto> items
    ) {}

    public record ConfirmPaymentRequest(@NotNull PaymentMethod method, String bankCode) {}

    public record PaymentDto(
            Long id, Long invoiceId, BigDecimal amount, PaymentMethod method,
            PaymentStatus status, String txnRef, String bankCode, String responseCode, LocalDateTime createdAt
    ) {}

    public record VnpayUrlResponse(String txnRef, String paymentUrl) {}

    public record VietQrResponse(
            String txnRef,
            String qrImageUrl,
            String bankName,
            String accountNumber,
            String accountName,
            BigDecimal amount,
            String transferContent
    ) {}
}
