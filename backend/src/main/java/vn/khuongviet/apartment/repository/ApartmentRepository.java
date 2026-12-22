package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Apartment;
import vn.khuongviet.apartment.domain.enums.ApartmentStatus;
import java.util.List;
import java.util.Optional;

public interface ApartmentRepository extends JpaRepository<Apartment, Long> {
    Optional<Apartment> findByCode(String code);
    List<Apartment> findByBuildingId(Long buildingId);
    List<Apartment> findByStatus(ApartmentStatus status);
    long countByStatus(ApartmentStatus status);
}
