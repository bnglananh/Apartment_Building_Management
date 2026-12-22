package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Vehicle;
import vn.khuongviet.apartment.domain.enums.VehicleStatus;
import vn.khuongviet.apartment.domain.enums.VehicleType;
import java.util.List;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    List<Vehicle> findByApartmentIdOrderByCreatedAtDesc(Long apartmentId);
    List<Vehicle> findByApartmentIdAndStatusAndVehicleType(Long apartmentId, VehicleStatus status, VehicleType vehicleType);
    long countByStatus(VehicleStatus status);
}
