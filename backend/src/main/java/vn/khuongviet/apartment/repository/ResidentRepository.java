package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Resident;
import java.util.List;
import java.util.Optional;

public interface ResidentRepository extends JpaRepository<Resident, Long> {
    List<Resident> findByApartmentId(Long apartmentId);
    Optional<Resident> findByApartmentIdAndHouseholdHeadTrue(Long apartmentId);
}
