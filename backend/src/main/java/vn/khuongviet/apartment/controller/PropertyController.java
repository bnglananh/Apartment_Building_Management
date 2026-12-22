package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.PropertyDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.PropertyService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PropertyController {
    private final PropertyService propertyService;
    private final CurrentUserService currentUserService;

    public PropertyController(PropertyService propertyService, CurrentUserService currentUserService) {
        this.propertyService = propertyService;
        this.currentUserService = currentUserService;
    }

    // ── Buildings ──
    @GetMapping("/buildings")
    public List<BuildingDto> listBuildings() { return propertyService.listBuildings(); }

    @PostMapping("/buildings")
    @PreAuthorize("hasRole('ADMIN')")
    public BuildingDto createBuilding(@Valid @RequestBody BuildingRequest req) { return propertyService.createBuilding(req); }

    @PutMapping("/buildings/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public BuildingDto updateBuilding(@PathVariable Long id, @Valid @RequestBody BuildingRequest req) { return propertyService.updateBuilding(id, req); }

    @DeleteMapping("/buildings/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteBuilding(@PathVariable Long id) { propertyService.deleteBuilding(id); }

    // ── Apartments ──
    @GetMapping("/apartments")
    public List<ApartmentDto> listApartments(@RequestParam(required = false) Long buildingId) {
        return propertyService.listApartments(buildingId);
    }

    @PostMapping("/apartments")
    @PreAuthorize("hasRole('ADMIN')")
    public ApartmentDto createApartment(@Valid @RequestBody ApartmentRequest req) { return propertyService.createApartment(req); }

    @PutMapping("/apartments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApartmentDto updateApartment(@PathVariable Long id, @Valid @RequestBody ApartmentRequest req) { return propertyService.updateApartment(id, req); }

    // ── Residents ──
    @GetMapping("/residents")
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public List<ResidentDto> listResidents(@RequestParam(required = false) Long apartmentId) {
        return propertyService.listResidents(apartmentId);
    }

    @GetMapping("/residents/my")
    public List<ResidentDto> myResidents() {
        var user = currentUserService.requireUser();
        if (user.getApartment() == null) return List.of();
        return propertyService.listResidents(user.getApartment().getId());
    }

    @PostMapping("/residents")
    @PreAuthorize("hasRole('ADMIN')")
    public ResidentDto createResident(@Valid @RequestBody ResidentRequest req) { return propertyService.createResident(req); }

    @PutMapping("/residents/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResidentDto updateResident(@PathVariable Long id, @Valid @RequestBody ResidentRequest req) { return propertyService.updateResident(id, req); }

    @DeleteMapping("/residents/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteResident(@PathVariable Long id) { propertyService.deleteResident(id); }

    // ── Users ──
    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserDto> listUsers() { return propertyService.listUsers(); }

    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public UserDto createUser(@Valid @RequestBody CreateUserRequest req) { return propertyService.createUser(req); }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UserDto updateUser(@PathVariable Long id, @RequestBody UpdateUserRequest req) { return propertyService.updateUser(id, req); }

    @PostMapping("/users/{id}/reset-password")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> resetPassword(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        String pwd = (body != null && body.get("password") != null) ? body.get("password") : "KhuongViet@2026";
        propertyService.resetPassword(id, pwd);
        return Map.of("message", "Đã đặt lại mật khẩu");
    }
}
