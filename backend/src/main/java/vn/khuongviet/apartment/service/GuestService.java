package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.Guest;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.GuestStatus;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.repository.GuestRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class GuestService {
    private final GuestRepository guestRepo;

    public GuestService(GuestRepository guestRepo) {
        this.guestRepo = guestRepo;
    }

    @Transactional(readOnly = true)
    public List<GuestDto> listAll() {
        return guestRepo.findAllByOrderByVisitDateDescCreatedAtDesc().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<GuestDto> myGuests(User user) {
        if (user.getApartment() == null) return List.of();
        return guestRepo.findByApartmentIdOrderByVisitDateDescCreatedAtDesc(user.getApartment().getId()).stream().map(this::toDto).toList();
    }

    public GuestDto register(GuestRequest req, User user) {
        if (user.getApartment() == null) throw ApiException.badRequest("Tài khoản chưa gắn căn hộ");
        Guest g = new Guest();
        g.setApartment(user.getApartment());
        g.setRegisteredBy(user);
        g.setFullName(req.fullName().trim());
        g.setIdNumber(req.idNumber());
        g.setPhone(req.phone());
        g.setPlateNumber(req.plateNumber());
        g.setVisitDate(req.visitDate());
        g.setNote(req.note());
        g.setStatus(GuestStatus.REGISTERED);
        return toDto(guestRepo.save(g));
    }

    public GuestDto checkIn(Long id) {
        Guest g = guestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy khách"));
        if (g.getStatus() != GuestStatus.REGISTERED) {
            throw ApiException.badRequest("Chỉ được check-in khách ở trạng thái Đã đăng ký");
        }
        g.setStatus(GuestStatus.CHECKED_IN);
        g.setCheckInAt(LocalDateTime.now());
        return toDto(guestRepo.save(g));
    }

    public GuestDto checkOut(Long id) {
        Guest g = guestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy khách"));
        if (g.getStatus() != GuestStatus.CHECKED_IN) {
            throw ApiException.badRequest("Chỉ được check-out khách đang ở trong tòa nhà");
        }
        g.setStatus(GuestStatus.CHECKED_OUT);
        g.setCheckOutAt(LocalDateTime.now());
        return toDto(guestRepo.save(g));
    }

    public GuestDto cancel(Long id, User user) {
        Guest g = guestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy khách"));
        boolean isStaff = user.getRoles().contains(RoleName.ADMIN) || user.getRoles().contains(RoleName.SECURITY);
        if (!isStaff && (user.getApartment() == null || !user.getApartment().getId().equals(g.getApartment().getId()))) {
            throw ApiException.forbidden("Không có quyền hủy đăng ký khách của căn hộ khác");
        }
        if (g.getStatus() != GuestStatus.REGISTERED) {
            throw ApiException.badRequest("Chỉ được hủy khi khách chưa check-in");
        }
        g.setStatus(GuestStatus.CANCELLED);
        return toDto(guestRepo.save(g));
    }

    private GuestDto toDto(Guest g) {
        return new GuestDto(
                g.getId(), g.getApartment().getId(), g.getApartment().getCode(), g.getRegisteredBy().getFullName(),
                g.getFullName(), g.getIdNumber(), g.getPhone(), g.getPlateNumber(),
                g.getVisitDate(), g.getNote(), g.getStatus(), g.getCheckInAt(), g.getCheckOutAt()
        );
    }
}
