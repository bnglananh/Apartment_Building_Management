package vn.khuongviet.apartment.controller;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.service.AnnouncementService;
import vn.khuongviet.apartment.service.CurrentUserService;

import java.util.List;

@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {
    private final AnnouncementService announcementService;
    private final CurrentUserService currentUserService;

    public AnnouncementController(AnnouncementService announcementService, CurrentUserService currentUserService) {
        this.announcementService = announcementService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public List<AnnouncementDto> listAll() { return announcementService.listAll(); }

    @GetMapping("/my")
    public List<AnnouncementDto> myAnnouncements() { return announcementService.listForUser(currentUserService.requireUser()); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public AnnouncementDto create(@Valid @RequestBody AnnouncementRequest req) {
        return announcementService.create(req, currentUserService.requireUser());
    }

    @PutMapping("/{id}/pin")
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public AnnouncementDto togglePin(@PathVariable Long id) { return announcementService.togglePin(id); }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','BOARD')")
    public void delete(@PathVariable Long id) { announcementService.delete(id); }
}
