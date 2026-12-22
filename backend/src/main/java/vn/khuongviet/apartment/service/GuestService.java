package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.Guest;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.GuestStatus;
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
        g.setStatus(GuestStatus.CHECKED_IN);
        g.setCheckInAt(LocalDateTime.now());
        return toDto(guestRepo.save(g));
    }

    public GuestDto checkOut(Long id) {
        Guest g = guestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy khách"));
        g.setStatus(GuestStatus.CHECKED_OUT);
        g.setCheckOutAt(LocalDateTime.now());
        return toDto(guestRepo.save(g));
    }

    public GuestDto cancel(Long id) {
        Guest g = guestRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy khách"));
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
