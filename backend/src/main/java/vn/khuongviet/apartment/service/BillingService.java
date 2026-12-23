package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.*;
import vn.khuongviet.apartment.dto.BillingDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class BillingService {
    private final FeeTypeRepository feeTypeRepo;
    private final MeterReadingRepository meterRepo;
    private final InvoiceRepository invoiceRepo;
    private final ApartmentRepository apartmentRepo;
    private final VehicleRepository vehicleRepo;
    private final NotificationService notificationService;

    public BillingService(FeeTypeRepository feeTypeRepo, MeterReadingRepository meterRepo, InvoiceRepository invoiceRepo,
                          ApartmentRepository apartmentRepo, VehicleRepository vehicleRepo, NotificationService notificationService) {
        this.feeTypeRepo = feeTypeRepo;
        this.meterRepo = meterRepo;
        this.invoiceRepo = invoiceRepo;
        this.apartmentRepo = apartmentRepo;
        this.vehicleRepo = vehicleRepo;
        this.notificationService = notificationService;
    }

    // ── FeeTypes ──
    @Transactional(readOnly = true)
    public List<FeeTypeDto> listFeeTypes() {
        return feeTypeRepo.findAll().stream().map(this::toFeeTypeDto).toList();
    }

    public FeeTypeDto saveFeeType(Long id, FeeTypeRequest req) {
        FeeType f = id != null
                ? feeTypeRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy loại phí"))
                : new FeeType();
        f.setCode(req.code().trim().toUpperCase());
        f.setName(req.name().trim());
        f.setCalcMethod(req.calcMethod());
        f.setUnitPrice(req.unitPrice());
        f.setUnit(req.unit());
        f.setTiers(req.tiers());
        f.setVehicleType(req.vehicleType());
        f.setActive(req.active());
        return toFeeTypeDto(feeTypeRepo.save(f));
    }

    // ── MeterReadings ──
    @Transactional(readOnly = true)
    public List<MeterReadingDto> listReadings(String billingPeriod) {
        return meterRepo.findByBillingPeriod(billingPeriod).stream().map(this::toMeterDto).toList();
    }

    public MeterReadingDto recordMeterReading(MeterReadingRequest req) {
        Apartment apt = apartmentRepo.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        if (invoiceRepo.existsByApartmentIdAndBillingPeriod(apt.getId(), req.billingPeriod())) {
            throw ApiException.conflict("Căn hộ đã xuất hóa đơn kỳ " + req.billingPeriod() + ", không thể sửa chỉ số");
        }
        MeterReading mr = meterRepo
                .findByApartmentIdAndBillingPeriodAndMeterType(apt.getId(), req.billingPeriod(), req.meterType())
                .orElseGet(MeterReading::new);
        int oldIdx;
        if (req.oldIndex() != null) {
            oldIdx = req.oldIndex();
        } else if (mr.getId() != null) {
            oldIdx = mr.getOldIndex();
        } else {
            oldIdx = meterRepo.findTopByApartmentIdAndMeterTypeOrderByBillingPeriodDesc(apt.getId(), req.meterType())
                    .map(MeterReading::getNewIndex)
                    .orElse(0);
        }
        if (req.newIndex() < oldIdx) {
            throw ApiException.badRequest("Chỉ số mới không được nhỏ hơn chỉ số cũ");
        }
        mr.setApartment(apt);
        mr.setBillingPeriod(req.billingPeriod());
        mr.setMeterType(req.meterType());
        mr.setOldIndex(oldIdx);
        mr.setNewIndex(req.newIndex());
        return toMeterDto(meterRepo.save(mr));
    }

    // ── Generate Invoices (Idempotent) ──
    public GenerateInvoicesResult generateInvoices(String billingPeriod) {
        List<Apartment> occupied = apartmentRepo.findByStatus(ApartmentStatus.OCCUPIED);
        List<FeeType> activeFees = feeTypeRepo.findByActiveTrue();
        int created = 0;
        int skipped = 0;
        List<String> warnings = new ArrayList<>();

        for (Apartment apt : occupied) {
            if (invoiceRepo.existsByApartmentIdAndBillingPeriod(apt.getId(), billingPeriod)) {
                skipped++;
                continue;
            }
            Invoice inv = new Invoice();
            inv.setApartment(apt);
            inv.setBillingPeriod(billingPeriod);
            inv.setStatus(InvoiceStatus.UNPAID);
            inv.setDueDate(LocalDate.now().plusDays(10));

            BigDecimal total = BigDecimal.ZERO;
            for (FeeType fee : activeFees) {
                InvoiceItem item = computeItem(inv, apt, fee, billingPeriod, warnings);
                if (item != null && item.getAmount().compareTo(BigDecimal.ZERO) > 0) {
                    inv.getItems().add(item);
                    total = total.add(item.getAmount());
                }
            }
            inv.setTotalAmount(total);
            inv = invoiceRepo.save(inv);
            created++;

            notificationService.notifyApartment(
                    apt.getId(),
                    "Có hóa đơn mới kỳ " + billingPeriod,
                    "Tổng tiền: " + total.toPlainString() + " VND. Hạn thanh toán: " + inv.getDueDate(),
                    "INVOICE",
                    inv.getId()
            );
        }
        return new GenerateInvoicesResult(created, skipped, warnings);
    }

    private InvoiceItem computeItem(Invoice inv, Apartment apt, FeeType fee, String period, List<String> warnings) {
        InvoiceItem item = new InvoiceItem();
        item.setInvoice(inv);
        item.setFeeName(fee.getName());
        item.setUnitPrice(fee.getUnitPrice());

        switch (fee.getCalcMethod()) {
            case FIXED -> {
                item.setQuantity(BigDecimal.ONE);
                item.setDescription("Phí cố định tháng " + period);
                item.setAmount(fee.getUnitPrice());
            }
            case PER_M2 -> {
                item.setQuantity(apt.getArea());
                item.setDescription(apt.getArea() + " m² × " + fee.getUnitPrice());
                item.setAmount(apt.getArea().multiply(fee.getUnitPrice()).setScale(0, RoundingMode.HALF_UP));
            }
            case ELECTRIC_TIERED -> {
                var mr = meterRepo.findByApartmentIdAndBillingPeriodAndMeterType(apt.getId(), period, MeterType.ELECTRIC);
                if (mr.isEmpty()) {
                    warnings.add(apt.getCode() + ": thiếu chỉ số điện kỳ " + period);
                    return null;
                }
                int kwh = mr.get().getNewIndex() - mr.get().getOldIndex();
                BigDecimal amount = calculateTieredElectricity(kwh, fee.getTiers(), fee.getUnitPrice());
                item.setQuantity(BigDecimal.valueOf(kwh));
                item.setDescription(kwh + " kWh (bậc thang)");
                item.setAmount(amount);
            }
            case METERED -> {
                var mr = meterRepo.findByApartmentIdAndBillingPeriodAndMeterType(apt.getId(), period, MeterType.WATER);
                if (mr.isEmpty()) {
                    warnings.add(apt.getCode() + ": thiếu chỉ số nước kỳ " + period);
                    return null;
                }
                int m3 = mr.get().getNewIndex() - mr.get().getOldIndex();
                item.setQuantity(BigDecimal.valueOf(m3));
                item.setDescription(m3 + " m³ × " + fee.getUnitPrice());
                item.setAmount(fee.getUnitPrice().multiply(BigDecimal.valueOf(m3)));
            }
            case PER_VEHICLE -> {
                if (fee.getVehicleType() == null) return null;
                int count = vehicleRepo.findByApartmentIdAndStatusAndVehicleType(apt.getId(), VehicleStatus.APPROVED, fee.getVehicleType()).size();
                if (count == 0) return null;
                item.setQuantity(BigDecimal.valueOf(count));
                item.setDescription(count + " xe × " + fee.getUnitPrice());
                item.setAmount(fee.getUnitPrice().multiply(BigDecimal.valueOf(count)));
            }
        }
        return item;
    }

    /** Tính tiền điện bậc thang theo chuỗi "50:1984,50:2050,100:2380,0:3460" (0 = không giới hạn). */
    public BigDecimal calculateTieredElectricity(int kwh, String tiers, BigDecimal fallbackPrice) {
        if (kwh <= 0) return BigDecimal.ZERO;
        if (tiers == null || tiers.isBlank()) {
            return fallbackPrice.multiply(BigDecimal.valueOf(kwh));
        }
        int remaining = kwh;
        BigDecimal total = BigDecimal.ZERO;
        for (String part : tiers.split(",")) {
            if (remaining <= 0) break;
            String[] kv = part.trim().split(":");
            if (kv.length != 2) continue;
            int cap = Integer.parseInt(kv[0].trim());
            BigDecimal price = new BigDecimal(kv[1].trim());
            int used = (cap <= 0) ? remaining : Math.min(remaining, cap);
            total = total.add(price.multiply(BigDecimal.valueOf(used)));
            remaining -= used;
        }
        return total;
    }

    @Transactional(readOnly = true)
    public List<InvoiceDto> listInvoices(String billingPeriod) {
        List<Invoice> list = (billingPeriod != null && !billingPeriod.isBlank())
                ? invoiceRepo.findByBillingPeriod(billingPeriod)
                : invoiceRepo.findAll();
        return list.stream().map(this::toInvoiceDto).toList();
    }

    @Transactional(readOnly = true)
    public List<InvoiceDto> myInvoices(User user) {
        if (user.getApartment() == null) return List.of();
        return invoiceRepo.findByApartmentIdOrderByBillingPeriodDesc(user.getApartment().getId())
                .stream().map(this::toInvoiceDto).toList();
    }

    public int markOverdueInvoices() {
        List<Invoice> overdue = invoiceRepo.findByStatusAndDueDateBefore(InvoiceStatus.UNPAID, LocalDate.now());
        overdue.forEach(i -> i.setStatus(InvoiceStatus.OVERDUE));
        invoiceRepo.saveAll(overdue);
        return overdue.size();
    }

    private FeeTypeDto toFeeTypeDto(FeeType f) {
        return new FeeTypeDto(f.getId(), f.getCode(), f.getName(), f.getCalcMethod(),
                f.getUnitPrice(), f.getUnit(), f.getTiers(), f.getVehicleType(), f.isActive());
    }

    private MeterReadingDto toMeterDto(MeterReading m) {
        return new MeterReadingDto(m.getId(), m.getApartment().getId(), m.getApartment().getCode(),
                m.getBillingPeriod(), m.getMeterType(), m.getOldIndex(), m.getNewIndex(), m.getNewIndex() - m.getOldIndex());
    }

    public InvoiceDto toInvoiceDto(Invoice inv) {
        List<InvoiceItemDto> items = inv.getItems().stream()
                .map(it -> new InvoiceItemDto(it.getId(), it.getFeeName(), it.getDescription(), it.getQuantity(), it.getUnitPrice(), it.getAmount()))
                .toList();
        return new InvoiceDto(inv.getId(), inv.getApartment().getId(), inv.getApartment().getCode(),
                inv.getBillingPeriod(), inv.getTotalAmount(), inv.getStatus(), inv.getDueDate(),
                inv.getPaidAt(), inv.getPaymentMethod(), items);
    }
}
