package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.khuongviet.apartment.domain.AmenityBooking;
import vn.khuongviet.apartment.domain.enums.BookingStatus;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface AmenityBookingRepository extends JpaRepository<AmenityBooking, Long> {
    List<AmenityBooking> findByApartmentIdOrderByBookingDateDescStartTimeDesc(Long apartmentId);
    List<AmenityBooking> findByAmenityIdAndBookingDateAndStatus(Long amenityId, LocalDate date, BookingStatus status);

    @Query("""
            SELECT COUNT(b) > 0 FROM AmenityBooking b
            WHERE b.amenity.id = :amenityId
              AND b.bookingDate = :date
              AND b.status = vn.khuongviet.apartment.domain.enums.BookingStatus.CONFIRMED
              AND b.startTime < :endTime
              AND :startTime < b.endTime
            """)
    boolean existsConflict(Long amenityId, LocalDate date, LocalTime startTime, LocalTime endTime);
}
