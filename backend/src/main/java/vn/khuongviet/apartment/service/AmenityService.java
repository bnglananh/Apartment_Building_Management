package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.Amenity;
import vn.khuongviet.apartment.domain.AmenityBooking;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.enums.BookingStatus;
import vn.khuongviet.apartment.domain.enums.RoleName;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.repository.AmenityBookingRepository;
import vn.khuongviet.apartment.repository.AmenityRepository;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class AmenityService {
    private final AmenityRepository amenityRepo;
    private final AmenityBookingRepository bookingRepo;

    public AmenityService(AmenityRepository amenityRepo, AmenityBookingRepository bookingRepo) {
        this.amenityRepo = amenityRepo;
        this.bookingRepo = bookingRepo;
    }

    @Transactional(readOnly = true)
    public List<AmenityDto> listAmenities(boolean activeOnly) {
        List<Amenity> list = activeOnly ? amenityRepo.findByActiveTrue() : amenityRepo.findAll();
        return list.stream().map(this::toAmenityDto).toList();
    }

    public AmenityDto saveAmenity(Long id, AmenityRequest req) {
        Amenity a = id != null
                ? amenityRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tiện ích"))
                : new Amenity();
        a.setName(req.name().trim());
        a.setDescription(req.description());
        a.setLocation(req.location());
        a.setImageUrl(req.imageUrl());
        a.setOpenTime(req.openTime());
        a.setCloseTime(req.closeTime());
        a.setMaxHoursPerBooking(req.maxHoursPerBooking());
        a.setPricePerHour(req.pricePerHour());
        a.setActive(req.active());
        return toAmenityDto(amenityRepo.save(a));
    }

    @Transactional(readOnly = true)
    public List<BookingDto> listBookings() {
        return bookingRepo.findAll().stream().map(this::toBookingDto).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingDto> myBookings(User user) {
        if (user.getApartment() == null) return List.of();
        return bookingRepo.findByApartmentIdOrderByBookingDateDescStartTimeDesc(user.getApartment().getId())
                .stream().map(this::toBookingDto).toList();
    }

    public BookingDto book(BookingRequest req, User user) {
        if (user.getApartment() == null) throw ApiException.badRequest("Tài khoản chưa gắn căn hộ");
        Amenity a = amenityRepo.findById(req.amenityId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy tiện ích"));
        if (!a.isActive()) throw ApiException.badRequest("Tiện ích hiện tạm đóng");
        if (req.bookingDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Không thể đặt tiện ích cho ngày trong quá khứ");
        }
        if (!req.startTime().isBefore(req.endTime())) throw ApiException.badRequest("Giờ kết thúc phải sau giờ bắt đầu");
        if (req.startTime().isBefore(a.getOpenTime()) || req.endTime().isAfter(a.getCloseTime())) {
            throw ApiException.badRequest("Khung giờ ngoài thời gian hoạt động của tiện ích");
        }
        long minutes = Duration.between(req.startTime(), req.endTime()).toMinutes();
        if (minutes > a.getMaxHoursPerBooking() * 60L) {
            throw ApiException.badRequest("Tối đa " + a.getMaxHoursPerBooking() + " giờ mỗi lượt đặt");
        }
        if (bookingRepo.existsConflict(a.getId(), req.bookingDate(), req.startTime(), req.endTime())) {
            throw ApiException.conflict("Khung giờ này đã có cư dân khác đặt");
        }
        AmenityBooking b = new AmenityBooking();
        b.setAmenity(a);
        b.setApartment(user.getApartment());
        b.setUser(user);
        b.setBookingDate(req.bookingDate());
        b.setStartTime(req.startTime());
        b.setEndTime(req.endTime());
        b.setNote(req.note());
        b.setStatus(BookingStatus.CONFIRMED);
        return toBookingDto(bookingRepo.save(b));
    }

    public BookingDto cancelBooking(Long id, User user) {
        AmenityBooking b = bookingRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy lịch đặt"));
        boolean isStaff = user.getRoles().contains(RoleName.ADMIN) || user.getRoles().contains(RoleName.SECURITY);
        if (!isStaff && (user.getApartment() == null || !user.getApartment().getId().equals(b.getApartment().getId()))) {
            throw ApiException.forbidden("Không có quyền hủy lịch đặt của căn hộ khác");
        }
        if (b.getStatus() != BookingStatus.CONFIRMED) {
            throw ApiException.badRequest("Lịch đặt này đã được hủy trước đó");
        }
        b.setStatus(BookingStatus.CANCELLED);
        return toBookingDto(bookingRepo.save(b));
    }

    private AmenityDto toAmenityDto(Amenity a) {
        return new AmenityDto(a.getId(), a.getName(), a.getDescription(), a.getLocation(), a.getImageUrl(),
                a.getOpenTime(), a.getCloseTime(), a.getMaxHoursPerBooking(), a.getPricePerHour(), a.isActive());
    }

    private BookingDto toBookingDto(AmenityBooking b) {
        return new BookingDto(b.getId(), b.getAmenity().getId(), b.getAmenity().getName(),
                b.getApartment().getId(), b.getApartment().getCode(), b.getUser().getFullName(),
                b.getBookingDate(), b.getStartTime(), b.getEndTime(), b.getStatus(), b.getNote());
    }
}
