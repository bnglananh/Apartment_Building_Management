package vn.khuongviet.apartment.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.UserNotification;
import vn.khuongviet.apartment.dto.ServiceDtos.NotificationDto;
import vn.khuongviet.apartment.repository.UserNotificationRepository;
import vn.khuongviet.apartment.repository.UserRepository;

import java.util.List;

@Service
@Transactional
public class NotificationService {
    private final UserNotificationRepository notificationRepo;
    private final UserRepository userRepo;
    private final SimpMessagingTemplate messaging;

    public NotificationService(UserNotificationRepository notificationRepo, UserRepository userRepo, SimpMessagingTemplate messaging) {
        this.notificationRepo = notificationRepo;
        this.userRepo = userRepo;
        this.messaging = messaging;
    }

    public void notifyUser(User user, String title, String body, String type, Long refId) {
        UserNotification n = new UserNotification();
        n.setUser(user);
        n.setTitle(title);
        n.setBody(body);
        n.setNotifType(type);
        n.setRefId(refId);
        n = notificationRepo.save(n);
        messaging.convertAndSendToUser(user.getUsername(), "/queue/notifications", toDto(n));
    }

    public void notifyApartment(Long apartmentId, String title, String body, String type, Long refId) {
        for (User u : userRepo.findByApartmentId(apartmentId)) {
            notifyUser(u, title, body, type, refId);
        }
    }

    public void notifyAllResidents(String title, String body, String type, Long refId) {
        for (User u : userRepo.findAll()) {
            if (u.isEnabled() && u.getApartment() != null) {
                notifyUser(u, title, body, type, refId);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> myNotifications(Long userId) {
        return notificationRepo.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notificationRepo.countByUserIdAndReadFalse(userId);
    }

    public void markRead(Long id, Long userId) {
        notificationRepo.findById(id).ifPresent(n -> {
            if (n.getUser().getId().equals(userId)) {
                n.setRead(true);
                notificationRepo.save(n);
            }
        });
    }

    public void markAllRead(Long userId) {
        List<UserNotification> list = notificationRepo.findByUserIdOrderByCreatedAtDesc(userId);
        list.forEach(n -> n.setRead(true));
        notificationRepo.saveAll(list);
    }

    private NotificationDto toDto(UserNotification n) {
        return new NotificationDto(n.getId(), n.getTitle(), n.getBody(), n.getNotifType(), n.getRefId(), n.isRead(), n.getCreatedAt());
    }
}
