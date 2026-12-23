package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.service.AmenityService;
import vn.khuongviet.apartment.service.CurrentUserService;

import java.util.List;

@RestController
@RequestMapping("/api/amenities")
public class AmenityController {
    private final AmenityService amenityService;
    private final CurrentUserService currentUserService;

    public AmenityController(AmenityService amenityService, CurrentUserService currentUserService) {
        this.amenityService = amenityService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<AmenityDto> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return amenityService.listAmenities(activeOnly);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public AmenityDto create(@Valid @RequestBody AmenityRequest req) { return amenityService.saveAmenity(null, req); }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public AmenityDto update(@PathVariable Long id, @Valid @RequestBody AmenityRequest req) { return amenityService.saveAmenity(id, req); }

    @GetMapping("/bookings")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY','BOARD')")
    public List<BookingDto> listBookings() { return amenityService.listBookings(); }

    @GetMapping("/bookings/my")
    public List<BookingDto> myBookings() { return amenityService.myBookings(currentUserService.requireUser()); }

    @PostMapping("/bookings")
    public BookingDto book(@Valid @RequestBody BookingRequest req) {
        return amenityService.book(req, currentUserService.requireUser());
    }

    @PutMapping("/bookings/{id}/cancel")
    public BookingDto cancel(@PathVariable Long id) { return amenityService.cancelBooking(id, currentUserService.requireUser()); }
}
