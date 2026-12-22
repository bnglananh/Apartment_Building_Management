package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.MeterReading;
import vn.khuongviet.apartment.domain.enums.MeterType;
import java.util.List;
import java.util.Optional;

public interface MeterReadingRepository extends JpaRepository<MeterReading, Long> {
    List<MeterReading> findByBillingPeriod(String billingPeriod);
    Optional<MeterReading> findByApartmentIdAndBillingPeriodAndMeterType(Long apartmentId, String billingPeriod, MeterType meterType);
    Optional<MeterReading> findTopByApartmentIdAndMeterTypeOrderByBillingPeriodDesc(Long apartmentId, MeterType meterType);
}
