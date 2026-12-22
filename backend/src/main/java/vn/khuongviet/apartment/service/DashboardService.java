package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.domain.Invoice;
import vn.khuongviet.apartment.domain.enums.*;
import vn.khuongviet.apartment.dto.ServiceDtos.DashboardSummaryDto;
import vn.khuongviet.apartment.repository.*;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class DashboardService {
    private final ApartmentRepository apartmentRepo;
    private final ResidentRepository residentRepo;
    private final InvoiceRepository invoiceRepo;
    private final MaintenanceRequestRepository requestRepo;
    private final VehicleRepository vehicleRepo;

    public DashboardService(ApartmentRepository apartmentRepo, ResidentRepository residentRepo,
                            InvoiceRepository invoiceRepo, MaintenanceRequestRepository requestRepo,
                            VehicleRepository vehicleRepo) {
        this.apartmentRepo = apartmentRepo;
        this.residentRepo = residentRepo;
        this.invoiceRepo = invoiceRepo;
        this.requestRepo = requestRepo;
        this.vehicleRepo = vehicleRepo;
    }

    public DashboardSummaryDto summary() {
        String currentPeriod = YearMonth.now().toString();
        BigDecimal paidRevenue = invoiceRepo.findByBillingPeriod(currentPeriod).stream()
                .filter(i -> i.getStatus() == InvoiceStatus.PAID)
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal debt = invoiceRepo.findByStatusIn(List.of(InvoiceStatus.UNPAID, InvoiceStatus.OVERDUE)).stream()
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long openReq = requestRepo.countByStatusIn(List.of(RequestStatus.NEW, RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS));
        long pendingVeh = vehicleRepo.countByStatus(VehicleStatus.PENDING);

        return new DashboardSummaryDto(
                apartmentRepo.count(),
                apartmentRepo.countByStatus(ApartmentStatus.OCCUPIED),
                residentRepo.count(),
                paidRevenue,
                debt,
                openReq,
                pendingVeh
        );
    }
}
