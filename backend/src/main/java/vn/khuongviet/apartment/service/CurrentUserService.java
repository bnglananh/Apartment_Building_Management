package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.repository.ResidentRepository;
import vn.khuongviet.apartment.repository.UserRepository;
import vn.khuongviet.apartment.security.SecurityUtils;

@Service
public class CurrentUserService {
    private final UserRepository userRepository;
    private final ResidentRepository residentRepository;

    public CurrentUserService(UserRepository userRepository, ResidentRepository residentRepository) {
        this.userRepository = userRepository;
        this.residentRepository = residentRepository;
    }

    public User requireUser() {
        Long id = SecurityUtils.requirePrincipal().getId();
        return userRepository.findById(id).orElseThrow(() -> ApiException.unauthorized("Tài khoản không tồn tại"));
    }

    public boolean isHouseholdHead(User user) {
        User managed = user.getId() != null ? userRepository.findById(user.getId()).orElse(user) : user;
        if (managed.getResident() != null && managed.getResident().isHouseholdHead()) return true;
        if (managed.getApartment() == null) return false;
        return residentRepository.findByApartmentIdAndHouseholdHeadTrue(managed.getApartment().getId())
                .map(r -> r.getFullName().equalsIgnoreCase(managed.getFullName()))
                .orElse(false);
    }

    public boolean isStaffOrBoard(User user) {
        return user.getRoles().stream().anyMatch(r -> r != RoleName.RESIDENT);
    }
}
