package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Guest;
import java.util.List;

public interface GuestRepository extends JpaRepository<Guest, Long> {
    List<Guest> findByApartmentIdOrderByVisitDateDescCreatedAtDesc(Long apartmentId);
    List<Guest> findAllByOrderByVisitDateDescCreatedAtDesc();
}
