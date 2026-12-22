package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.Announcement;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.AnnouncementScope;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.repository.*;

import java.util.List;

@Service
@Transactional
public class AnnouncementService {
    private final AnnouncementRepository announcementRepo;
    private final BuildingRepository buildingRepo;
    private final ApartmentRepository apartmentRepo;
    private final NotificationService notificationService;

    public AnnouncementService(AnnouncementRepository announcementRepo, BuildingRepository buildingRepo,
                               ApartmentRepository apartmentRepo, NotificationService notificationService) {
        this.announcementRepo = announcementRepo;
        this.buildingRepo = buildingRepo;
        this.apartmentRepo = apartmentRepo;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<AnnouncementDto> listForUser(User user) {
        return announcementRepo.findAllByOrderByPinnedDescCreatedAtDesc().stream()
                .filter(a -> matchesUser(a, user))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AnnouncementDto> listAll() {
        return announcementRepo.findAllByOrderByPinnedDescCreatedAtDesc().stream().map(this::toDto).toList();
    }

    public AnnouncementDto create(AnnouncementRequest req, User author) {
        Announcement a = new Announcement();
        a.setTitle(req.title().trim());
        a.setContent(req.content().trim());
        a.setScope(req.scope());
        a.setPinned(req.pinned());
        a.setCreatedBy(author);
        if (req.buildingId() != null) {
            a.setBuilding(buildingRepo.findById(req.buildingId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà")));
        }
        a.setFloorNumber(req.floorNumber());
        if (req.apartmentId() != null) {
            a.setApartment(apartmentRepo.findById(req.apartmentId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ")));
        }
        a = announcementRepo.save(a);

        if (a.getScope() == AnnouncementScope.APARTMENT && a.getApartment() != null) {
            notificationService.notifyApartment(a.getApartment().getId(), a.getTitle(), a.getContent(), "ANNOUNCEMENT", a.getId());
        } else {
            notificationService.notifyAllResidents(a.getTitle(), a.getContent(), "ANNOUNCEMENT", a.getId());
        }
        return toDto(a);
    }

    public AnnouncementDto togglePin(Long id) {
        Announcement a = announcementRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        a.setPinned(!a.isPinned());
        return toDto(announcementRepo.save(a));
    }

    public void delete(Long id) {
        announcementRepo.deleteById(id);
    }

    private boolean matchesUser(Announcement a, User user) {
        if (a.getScope() == AnnouncementScope.ALL) return true;
        if (user.getApartment() == null) return true;
        return switch (a.getScope()) {
            case BUILDING -> a.getBuilding() != null && a.getBuilding().getId().equals(user.getApartment().getBuilding().getId());
            case FLOOR -> a.getBuilding() != null && a.getBuilding().getId().equals(user.getApartment().getBuilding().getId())
                    && a.getFloorNumber() != null && a.getFloorNumber().equals(user.getApartment().getFloorNumber());
            case APARTMENT -> a.getApartment() != null && a.getApartment().getId().equals(user.getApartment().getId());
            default -> true;
        };
    }

    private AnnouncementDto toDto(Announcement a) {
        return new AnnouncementDto(
                a.getId(), a.getTitle(), a.getContent(), a.getScope(),
                a.getBuilding() != null ? a.getBuilding().getId() : null,
                a.getFloorNumber(),
                a.getApartment() != null ? a.getApartment().getId() : null,
                a.getCreatedBy().getFullName(), a.isPinned(), a.getCreatedAt()
        );
    }
}
