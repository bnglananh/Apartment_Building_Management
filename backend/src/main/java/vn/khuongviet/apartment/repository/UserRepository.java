package vn.khuongviet.apartment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.RoleName;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByResidentId(Long residentId);
    boolean existsByUsername(String username);
    List<User> findByApartmentId(Long apartmentId);
    List<User> findByRolesContaining(RoleName role);
}
