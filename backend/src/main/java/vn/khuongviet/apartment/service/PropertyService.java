package vn.khuongviet.apartment.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.ApartmentStatus;
import vn.khuongviet.apartment.dto.PropertyDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.util.List;

@Service
@Transactional
public class PropertyService {
    private final BuildingRepository buildingRepo;
    private final ApartmentRepository apartmentRepo;
    private final ResidentRepository residentRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public PropertyService(BuildingRepository buildingRepo, ApartmentRepository apartmentRepo,
                           ResidentRepository residentRepo, UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.buildingRepo = buildingRepo;
        this.apartmentRepo = apartmentRepo;
        this.residentRepo = residentRepo;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    // ── Buildings ──
    @Transactional(readOnly = true)
    public List<BuildingDto> listBuildings() {
        return buildingRepo.findAll().stream().map(this::toBuildingDto).toList();
    }

    public BuildingDto createBuilding(BuildingRequest req) {
        if (buildingRepo.existsByCode(req.code())) throw ApiException.conflict("Mã tòa đã tồn tại");
        Building b = new Building();
        b.setCode(req.code().trim().toUpperCase());
        b.setName(req.name().trim());
        b.setTotalFloors(req.totalFloors());
        b.setAddress(req.address());
        return toBuildingDto(buildingRepo.save(b));
    }

    public BuildingDto updateBuilding(Long id, BuildingRequest req) {
        Building b = buildingRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        b.setName(req.name().trim());
        b.setTotalFloors(req.totalFloors());
        b.setAddress(req.address());
        return toBuildingDto(buildingRepo.save(b));
    }

    public void deleteBuilding(Long id) {
        buildingRepo.deleteById(id);
    }

    // ── Apartments ──
    @Transactional(readOnly = true)
    public List<ApartmentDto> listApartments(Long buildingId) {
        List<Apartment> list = buildingId != null ? apartmentRepo.findByBuildingId(buildingId) : apartmentRepo.findAll();
        return list.stream().map(this::toApartmentDto).toList();
    }

    public ApartmentDto createApartment(ApartmentRequest req) {
        Building b = buildingRepo.findById(req.buildingId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        Apartment a = new Apartment();
        a.setCode(req.code().trim().toUpperCase());
        a.setBuilding(b);
        a.setFloorNumber(req.floorNumber());
        a.setArea(req.area());
        a.setBedrooms(req.bedrooms());
        a.setStatus(req.status() != null ? req.status() : ApartmentStatus.EMPTY);
        return toApartmentDto(apartmentRepo.save(a));
    }

    public ApartmentDto updateApartment(Long id, ApartmentRequest req) {
        Apartment a = apartmentRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        a.setFloorNumber(req.floorNumber());
        a.setArea(req.area());
        a.setBedrooms(req.bedrooms());
        if (req.status() != null) a.setStatus(req.status());
        return toApartmentDto(apartmentRepo.save(a));
    }

    // ── Residents ──
    @Transactional(readOnly = true)
    public List<ResidentDto> listResidents(Long apartmentId) {
        List<Resident> list = apartmentId != null ? residentRepo.findByApartmentId(apartmentId) : residentRepo.findAll();
        return list.stream().map(this::toResidentDto).toList();
    }

    public ResidentDto createResident(ResidentRequest req) {
        Apartment apt = apartmentRepo.findById(req.apartmentId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        if (req.householdHead()) {
            clearHouseholdHead(apt.getId());
        }
        Resident r = new Resident();
        r.setApartment(apt);
        applyResident(r, req);
        return toResidentDto(residentRepo.save(r));
    }

    public ResidentDto updateResident(Long id, ResidentRequest req) {
        Resident r = residentRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy nhân khẩu"));
        if (req.householdHead()) {
            clearHouseholdHead(r.getApartment().getId());
        }
        applyResident(r, req);
        return toResidentDto(residentRepo.save(r));
    }

    public void deleteResident(Long id) {
        residentRepo.deleteById(id);
    }

    private void clearHouseholdHead(Long apartmentId) {
        residentRepo.findByApartmentIdAndHouseholdHeadTrue(apartmentId).ifPresent(old -> {
            old.setHouseholdHead(false);
            residentRepo.save(old);
        });
    }

    private void applyResident(Resident r, ResidentRequest req) {
        r.setFullName(req.fullName().trim());
        r.setDateOfBirth(req.dateOfBirth());
        r.setGender(req.gender());
        r.setIdNumber(req.idNumber());
        r.setPhone(req.phone());
        r.setEmail(req.email());
        r.setRelation(req.relation());
        r.setHouseholdHead(req.householdHead());
        r.setMoveInDate(req.moveInDate());
    }

    // ── Users ──
    @Transactional(readOnly = true)
    public List<UserDto> listUsers() {
        return userRepo.findAll().stream().map(this::toUserDto).toList();
    }

    public UserDto createUser(CreateUserRequest req) {
        if (userRepo.existsByUsername(req.username())) throw ApiException.conflict("Tên đăng nhập đã tồn tại");
        User u = new User();
        u.setUsername(req.username().trim().toLowerCase());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setFullName(req.fullName().trim());
        u.setPhone(req.phone());
        u.setEmail(req.email());
        u.setRoles(req.roles());
        if (req.apartmentId() != null) {
            u.setApartment(apartmentRepo.findById(req.apartmentId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ")));
        }
        if (req.residentId() != null) {
            u.setResident(residentRepo.findById(req.residentId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy nhân khẩu")));
        }
        return toUserDto(userRepo.save(u));
    }

    public UserDto updateUser(Long id, UpdateUserRequest req) {
        User u = userRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (req.fullName() != null) u.setFullName(req.fullName().trim());
        if (req.phone() != null) u.setPhone(req.phone());
        if (req.email() != null) u.setEmail(req.email());
        if (req.roles() != null && !req.roles().isEmpty()) u.setRoles(req.roles());
        if (req.enabled() != null) u.setEnabled(req.enabled());
        if (req.apartmentId() != null) {
            u.setApartment(apartmentRepo.findById(req.apartmentId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ")));
        }
        return toUserDto(userRepo.save(u));
    }

    public void resetPassword(Long id, String newPassword) {
        User u = userRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        u.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(u);
    }

    private BuildingDto toBuildingDto(Building b) {
        return new BuildingDto(b.getId(), b.getCode(), b.getName(), b.getTotalFloors(), b.getAddress());
    }

    private ApartmentDto toApartmentDto(Apartment a) {
        List<Resident> res = residentRepo.findByApartmentId(a.getId());
        String head = res.stream().filter(Resident::isHouseholdHead).findFirst().map(Resident::getFullName).orElse(null);
        return new ApartmentDto(a.getId(), a.getCode(), a.getBuilding().getId(), a.getBuilding().getCode(),
                a.getBuilding().getName(), a.getFloorNumber(), a.getArea(), a.getBedrooms(), a.getStatus(), head, res.size());
    }

    private ResidentDto toResidentDto(Resident r) {
        return new ResidentDto(r.getId(), r.getApartment().getId(), r.getApartment().getCode(), r.getFullName(),
                r.getDateOfBirth(), r.getGender(), r.getIdNumber(), r.getPhone(), r.getEmail(), r.getRelation(),
                r.isHouseholdHead(), r.getMoveInDate());
    }

    private UserDto toUserDto(User u) {
        return new UserDto(u.getId(), u.getUsername(), u.getFullName(), u.getPhone(), u.getEmail(),
                u.getApartment() != null ? u.getApartment().getId() : null,
                u.getApartment() != null ? u.getApartment().getCode() : null,
                u.isEnabled(), u.getRoles());
    }
}
