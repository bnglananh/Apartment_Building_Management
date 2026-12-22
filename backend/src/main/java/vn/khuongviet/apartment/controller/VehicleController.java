package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.VehicleService;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {
    private final VehicleService vehicleService;
    private final CurrentUserService currentUserService;

    public VehicleController(VehicleService vehicleService, CurrentUserService currentUserService) {
        this.vehicleService = vehicleService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY','ACCOUNTANT')")
    public List<VehicleDto> listAll() { return vehicleService.listAll(); }

    @GetMapping("/my")
    public List<VehicleDto> myVehicles() { return vehicleService.myVehicles(currentUserService.requireUser()); }

    @PostMapping
    public VehicleDto register(@Valid @RequestBody VehicleRequest req) {
        return vehicleService.register(req, currentUserService.requireUser());
    }

    @PutMapping("/{id}/review")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY')")
    public VehicleDto review(@PathVariable Long id, @RequestBody ReviewVehicleRequest req) {
        return vehicleService.review(id, req);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        vehicleService.deleteMyVehicle(id, currentUserService.requireUser());
    }
}
