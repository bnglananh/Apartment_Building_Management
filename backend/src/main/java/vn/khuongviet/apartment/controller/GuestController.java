package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.GuestService;

import java.util.List;

@RestController
@RequestMapping("/api/guests")
public class GuestController {
    private final GuestService guestService;
    private final CurrentUserService currentUserService;

    public GuestController(GuestService guestService, CurrentUserService currentUserService) {
        this.guestService = guestService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY')")
    public List<GuestDto> listAll() { return guestService.listAll(); }

    @GetMapping("/my")
    public List<GuestDto> myGuests() { return guestService.myGuests(currentUserService.requireUser()); }

    @PostMapping
    public GuestDto register(@Valid @RequestBody GuestRequest req) {
        return guestService.register(req, currentUserService.requireUser());
    }

    @PutMapping("/{id}/check-in")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY')")
    public GuestDto checkIn(@PathVariable Long id) { return guestService.checkIn(id); }

    @PutMapping("/{id}/check-out")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY')")
    public GuestDto checkOut(@PathVariable Long id) { return guestService.checkOut(id); }

    @PutMapping("/{id}/cancel")
    public GuestDto cancel(@PathVariable Long id) { return guestService.cancel(id, currentUserService.requireUser()); }
}
