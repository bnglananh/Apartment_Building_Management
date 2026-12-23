package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.MaintenanceRequest;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.RequestStatus;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.repository.MaintenanceRequestRepository;
import vn.khuongviet.apartment.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class RequestService {
    private final MaintenanceRequestRepository requestRepo;
    private final UserRepository userRepo;
    private final NotificationService notificationService;

    public RequestService(MaintenanceRequestRepository requestRepo, UserRepository userRepo, NotificationService notificationService) {
        this.requestRepo = requestRepo;
        this.userRepo = userRepo;
        this.notificationService = notificationService;
    }

    public MaintenanceRequestDto create(CreateRequestDto req, User user) {
        if (user.getApartment() == null) throw ApiException.badRequest("Tài khoản chưa gắn căn hộ");
        MaintenanceRequest r = new MaintenanceRequest();
        r.setApartment(user.getApartment());
        r.setCreatedBy(user);
        r.setTitle(req.title().trim());
        r.setDescription(req.description().trim());
        r.setCategory(req.category().trim());
        r.setStatus(RequestStatus.NEW);
        if (req.images() != null) r.setImages(new ArrayList<>(req.images()));
        return toDto(requestRepo.save(r));
    }

    @Transactional(readOnly = true)
    public List<MaintenanceRequestDto> listAll(User user) {
        if (user.getRoles().contains(RoleName.TECHNICIAN) && !user.getRoles().contains(RoleName.ADMIN)) {
            return requestRepo.findByAssigneeIdOrderByCreatedAtDesc(user.getId()).stream().map(this::toDto).toList();
        }
        return requestRepo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<MaintenanceRequestDto> myRequests(User user) {
        if (user.getApartment() == null) return List.of();
        return requestRepo.findByApartmentIdOrderByCreatedAtDesc(user.getApartment().getId()).stream().map(this::toDto).toList();
    }

    public MaintenanceRequestDto assign(Long id, Long assigneeId) {
        MaintenanceRequest r = requestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phản ánh"));
        if (r.getStatus() == RequestStatus.DONE || r.getStatus() == RequestStatus.CANCELLED) {
            throw ApiException.badRequest("Không thể phân công phản ánh đã hoàn thành hoặc đã hủy");
        }
        User tech = userRepo.findById(assigneeId).orElseThrow(() -> ApiException.notFound("Không tìm thấy kỹ thuật viên"));
        r.setAssignee(tech);
        r.setStatus(RequestStatus.ASSIGNED);
        r = requestRepo.save(r);
        notificationService.notifyApartment(r.getApartment().getId(), "Phản ánh đã được tiếp nhận",
                "Yêu cầu \"" + r.getTitle() + "\" đã giao cho kỹ thuật viên " + tech.getFullName(), "REQUEST", r.getId());
        return toDto(r);
    }

    public MaintenanceRequestDto updateStatus(Long id, UpdateRequestStatusDto dto, User actor) {
        MaintenanceRequest r = requestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phản ánh"));
        if (r.getStatus() == RequestStatus.CANCELLED) {
            throw ApiException.badRequest("Không thể cập nhật phản ánh đã hủy");
        }
        if (actor.getRoles().contains(RoleName.TECHNICIAN) && !actor.getRoles().contains(RoleName.ADMIN)) {
            if (r.getAssignee() == null || !r.getAssignee().getId().equals(actor.getId())) {
                throw ApiException.forbidden("Bạn chỉ được cập nhật phản ánh được giao cho mình");
            }
        }
        r.setStatus(dto.status());
        if (dto.staffNote() != null) r.setStaffNote(dto.staffNote());
        if (dto.status() == RequestStatus.DONE) r.setCompletedAt(LocalDateTime.now());
        r = requestRepo.save(r);
        notificationService.notifyApartment(r.getApartment().getId(), "Cập nhật tiến độ phản ánh",
                "\"" + r.getTitle() + "\" chuyển sang trạng thái " + dto.status().name(), "REQUEST", r.getId());
        return toDto(r);
    }

    public MaintenanceRequestDto cancel(Long id, User user) {
        MaintenanceRequest r = requestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phản ánh"));
        if (user.getApartment() == null || !r.getApartment().getId().equals(user.getApartment().getId())) {
            throw ApiException.forbidden("Không có quyền hủy phản ánh này");
        }
        if (r.getStatus() != RequestStatus.NEW) {
            throw ApiException.badRequest("Chỉ được hủy phản ánh khi còn ở trạng thái Mới");
        }
        r.setStatus(RequestStatus.CANCELLED);
        return toDto(requestRepo.save(r));
    }

    public MaintenanceRequestDto rate(Long id, RateRequestDto dto, User user) {
        MaintenanceRequest r = requestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phản ánh"));
        if (user.getApartment() == null || !r.getApartment().getId().equals(user.getApartment().getId())) {
            throw ApiException.forbidden("Không có quyền đánh giá phản ánh của căn hộ khác");
        }
        if (r.getStatus() != RequestStatus.DONE) throw ApiException.badRequest("Chỉ đánh giá phản ánh đã hoàn thành");
        if (dto.rating() < 1 || dto.rating() > 5) throw ApiException.badRequest("Đánh giá từ 1 đến 5 sao");
        r.setRating(dto.rating());
        r.setFeedback(dto.feedback());
        return toDto(requestRepo.save(r));
    }

    private MaintenanceRequestDto toDto(MaintenanceRequest r) {
        return new MaintenanceRequestDto(
                r.getId(), r.getApartment().getId(), r.getApartment().getCode(), r.getCreatedBy().getFullName(),
                r.getTitle(), r.getDescription(), r.getCategory(), r.getStatus(),
                r.getAssignee() != null ? r.getAssignee().getId() : null,
                r.getAssignee() != null ? r.getAssignee().getFullName() : null,
                r.getStaffNote(), r.getRating(), r.getFeedback(), List.copyOf(r.getImages()),
                r.getCreatedAt(), r.getCompletedAt()
        );
    }
}
