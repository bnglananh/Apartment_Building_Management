package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.FeeType;
import java.util.List;
import java.util.Optional;

public interface FeeTypeRepository extends JpaRepository<FeeType, Long> {
    List<FeeType> findByActiveTrue();
    Optional<FeeType> findByCode(String code);
}
