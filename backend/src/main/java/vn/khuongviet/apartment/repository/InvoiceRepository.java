package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Invoice;
import vn.khuongviet.apartment.domain.enums.InvoiceStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    List<Invoice> findByApartmentIdOrderByBillingPeriodDesc(Long apartmentId);
    List<Invoice> findByBillingPeriod(String billingPeriod);
    Optional<Invoice> findByApartmentIdAndBillingPeriod(Long apartmentId, String billingPeriod);
    boolean existsByApartmentIdAndBillingPeriod(Long apartmentId, String billingPeriod);
    List<Invoice> findByStatusAndDueDateBefore(InvoiceStatus status, LocalDate date);
    List<Invoice> findByStatusIn(List<InvoiceStatus> statuses);
}
