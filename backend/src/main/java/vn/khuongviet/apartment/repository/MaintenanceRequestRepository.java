package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.MaintenanceRequest;
import vn.khuongviet.apartment.domain.enums.RequestStatus;
import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {
    List<MaintenanceRequest> findByApartmentIdOrderByCreatedAtDesc(Long apartmentId);
    List<MaintenanceRequest> findByAssigneeIdOrderByCreatedAtDesc(Long assigneeId);
    long countByStatusIn(List<RequestStatus> statuses);
}
