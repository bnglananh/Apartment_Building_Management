package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.RequestService;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class RequestController {
    private final RequestService requestService;
    private final CurrentUserService currentUserService;

    public RequestController(RequestService requestService, CurrentUserService currentUserService) {
        this.requestService = requestService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIAN','BOARD')")
    public List<MaintenanceRequestDto> listAll() { return requestService.listAll(currentUserService.requireUser()); }

    @GetMapping("/my")
    public List<MaintenanceRequestDto> myRequests() { return requestService.myRequests(currentUserService.requireUser()); }

    @PostMapping
    public MaintenanceRequestDto create(@Valid @RequestBody CreateRequestDto req) {
        return requestService.create(req, currentUserService.requireUser());
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public MaintenanceRequestDto assign(@PathVariable Long id, @Valid @RequestBody AssignRequestDto dto) {
        return requestService.assign(id, dto.assigneeId());
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIAN')")
    public MaintenanceRequestDto updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateRequestStatusDto dto) {
        return requestService.updateStatus(id, dto, currentUserService.requireUser());
    }

    @PutMapping("/{id}/cancel")
    public MaintenanceRequestDto cancel(@PathVariable Long id) {
        return requestService.cancel(id, currentUserService.requireUser());
    }

    @PutMapping("/{id}/rate")
    public MaintenanceRequestDto rate(@PathVariable Long id, @RequestBody RateRequestDto dto) {
        return requestService.rate(id, dto, currentUserService.requireUser());
    }
}
