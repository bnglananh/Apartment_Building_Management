package vn.khuongviet.apartment.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.khuongviet.apartment.common.ApiException;
import vn.khuongviet.apartment.domain.User;
import vn.khuongviet.apartment.domain.Vehicle;
import vn.khuongviet.apartment.domain.enums.VehicleStatus;
import vn.khuongviet.apartment.dto.ServiceDtos.*;
import vn.khuongviet.apartment.repository.VehicleRepository;

import java.util.List;

@Service
@Transactional
public class VehicleService {
    private final VehicleRepository vehicleRepo;
    private final NotificationService notificationService;

    public VehicleService(VehicleRepository vehicleRepo, NotificationService notificationService) {
        this.vehicleRepo = vehicleRepo;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<VehicleDto> listAll() {
        return vehicleRepo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<VehicleDto> myVehicles(User user) {
        if (user.getApartment() == null) return List.of();
        return vehicleRepo.findByApartmentIdOrderByCreatedAtDesc(user.getApartment().getId()).stream().map(this::toDto).toList();
    }

    public VehicleDto register(VehicleRequest req, User user) {
        if (user.getApartment() == null) throw ApiException.badRequest("Tài khoản chưa gắn căn hộ");
        Vehicle v = new Vehicle();
        v.setApartment(user.getApartment());
        v.setVehicleType(req.vehicleType());
        v.setPlateNumber(req.plateNumber().trim().toUpperCase());
        v.setBrand(req.brand());
        v.setColor(req.color());
        v.setOwnerName(req.ownerName() != null ? req.ownerName() : user.getFullName());
        v.setStatus(VehicleStatus.PENDING);
        return toDto(vehicleRepo.save(v));
    }

    public VehicleDto review(Long id, ReviewVehicleRequest req) {
        Vehicle v = vehicleRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký xe"));
        if (req.approve()) {
            if (req.cardNumber() == null || req.cardNumber().isBlank()) {
                throw ApiException.badRequest("Vui lòng nhập số thẻ từ khi duyệt xe");
            }
            v.setStatus(VehicleStatus.APPROVED);
            v.setCardNumber(req.cardNumber().trim());
            v.setRejectReason(null);
            notificationService.notifyApartment(v.getApartment().getId(), "Đăng ký xe đã được duyệt",
                    "Biển số " + v.getPlateNumber() + " đã được cấp thẻ " + v.getCardNumber(), "VEHICLE", v.getId());
        } else {
            v.setStatus(VehicleStatus.REJECTED);
            v.setRejectReason(req.rejectReason());
            notificationService.notifyApartment(v.getApartment().getId(), "Đăng ký xe bị từ chối",
                    "Biển số " + v.getPlateNumber() + ": " + req.rejectReason(), "VEHICLE", v.getId());
        }
        return toDto(vehicleRepo.save(v));
    }

    public void deleteMyVehicle(Long id, User user) {
        Vehicle v = vehicleRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký xe"));
        if (user.getApartment() == null || !v.getApartment().getId().equals(user.getApartment().getId())) {
            throw ApiException.forbidden("Không có quyền xóa phương tiện này");
        }
        if (v.getStatus() == VehicleStatus.APPROVED) {
            throw ApiException.badRequest("Không thể tự xóa xe đã duyệt");
        }
        vehicleRepo.delete(v);
    }

    private VehicleDto toDto(Vehicle v) {
        return new VehicleDto(
                v.getId(), v.getApartment().getId(), v.getApartment().getCode(), v.getVehicleType(),
                v.getPlateNumber(), v.getBrand(), v.getColor(), v.getOwnerName(),
                v.getCardNumber(), v.getStatus(), v.getRejectReason(), v.getCreatedAt()
        );
    }
}
