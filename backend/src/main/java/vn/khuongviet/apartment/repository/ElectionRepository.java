package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.Election;
import vn.khuongviet.apartment.domain.enums.ElectionStatus;
import java.time.LocalDateTime;
import java.util.List;

public interface ElectionRepository extends JpaRepository<Election, Long> {
    List<Election> findAllByOrderByStartAtDesc();
    List<Election> findByStatusAndStartAtLessThanEqual(ElectionStatus status, LocalDateTime now);
    List<Election> findByStatusAndEndAtLessThanEqual(ElectionStatus status, LocalDateTime now);
}
