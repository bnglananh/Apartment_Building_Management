package vn.khuongviet.apartment.controller;

import org.springframework.web.bind.annotation.*;
import vn.khuongviet.apartment.dto.ServiceDtos.NotificationDto;
import vn.khuongviet.apartment.service.CurrentUserService;
import vn.khuongviet.apartment.service.NotificationService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    public NotificationController(NotificationService notificationService, CurrentUserService currentUserService) {
        this.notificationService = notificationService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/my")
    public List<NotificationDto> myNotifications() {
        return notificationService.myNotifications(currentUserService.requireUser().getId());
    }

    @GetMapping("/my/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", notificationService.unreadCount(currentUserService.requireUser().getId()));
    }

    @PutMapping("/{id}/read")
    public void markRead(@PathVariable Long id) {
        notificationService.markRead(id, currentUserService.requireUser().getId());
    }

    @PostMapping("/my/read-all")
    public void markAllRead() {
        notificationService.markAllRead(currentUserService.requireUser().getId());
    }
}
