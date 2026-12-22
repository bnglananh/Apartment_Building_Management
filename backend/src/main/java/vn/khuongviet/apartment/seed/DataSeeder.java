package vn.khuongviet.apartment.seed;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import vn.khuongviet.apartment.domain.*;
import vn.khuongviet.apartment.domain.enums.*;
import vn.khuongviet.apartment.repository.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {
    private final BuildingRepository buildingRepo;
    private final ApartmentRepository apartmentRepo;
    private final ResidentRepository residentRepo;
    private final UserRepository userRepo;
    private final FeeTypeRepository feeTypeRepo;
    private final AmenityRepository amenityRepo;
    private final AnnouncementRepository announcementRepo;
    private final DeclarationCampaignRepository campaignRepo;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(BuildingRepository buildingRepo, ApartmentRepository apartmentRepo,
                      ResidentRepository residentRepo, UserRepository userRepo,
                      FeeTypeRepository feeTypeRepo, AmenityRepository amenityRepo,
                      AnnouncementRepository announcementRepo, DeclarationCampaignRepository campaignRepo,
                      PasswordEncoder passwordEncoder) {
        this.buildingRepo = buildingRepo;
        this.apartmentRepo = apartmentRepo;
        this.residentRepo = residentRepo;
        this.userRepo = userRepo;
        this.feeTypeRepo = feeTypeRepo;
        this.amenityRepo = amenityRepo;
        this.announcementRepo = announcementRepo;
        this.campaignRepo = campaignRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (buildingRepo.count() > 0) return;

        Building blockA = new Building();
        blockA.setCode("A");
        blockA.setName("Block A");
        blockA.setTotalFloors(20);
        blockA.setAddress("341 Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM");
        blockA = buildingRepo.save(blockA);

        Building blockB = new Building();
        blockB.setCode("B");
        blockB.setName("Block B");
        blockB.setTotalFloors(20);
        blockB.setAddress("343 Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM");
        blockB = buildingRepo.save(blockB);

        Apartment a0503 = createApt("A-05.03", blockA, 5, new BigDecimal("78.50"), 2, ApartmentStatus.OCCUPIED);
        Apartment a0804 = createApt("A-08.04", blockA, 8, new BigDecimal("92.40"), 3, ApartmentStatus.OCCUPIED);
        createApt("B-12.06", blockB, 12, new BigDecimal("68.20"), 2, ApartmentStatus.OCCUPIED);
        createApt("B-03.02", blockB, 3, new BigDecimal("56.50"), 1, ApartmentStatus.EMPTY);

        Resident minh = new Resident();
        minh.setApartment(a0503);
        minh.setFullName("Nguyễn Văn Minh");
        minh.setDateOfBirth(LocalDate.of(1988, 4, 14));
        minh.setGender("Nam");
        minh.setIdNumber("079088001234");
        minh.setPhone("0903412678");
        minh.setEmail("minh.nguyen@gmail.com");
        minh.setRelation("Chủ hộ");
        minh.setHouseholdHead(true);
        minh.setMoveInDate(LocalDate.of(2023, 6, 1));
        minh = residentRepo.save(minh);

        String pwd = passwordEncoder.encode("password123");
        User admin = createUser("quanly", pwd, "Lê Thị Thu Hà", "0901100001", "ha.le@khuongviet.vn", null, null, Set.of(RoleName.ADMIN));
        createUser("ketoan", pwd, "Nguyễn Thị Mai Anh", "0901100002", "anh.nguyen@khuongviet.vn", null, null, Set.of(RoleName.ACCOUNTANT));
        createUser("kythuat", pwd, "Trần Văn Hùng", "0901100003", "hung.tran@khuongviet.vn", null, null, Set.of(RoleName.TECHNICIAN));
        createUser("baove", pwd, "Phạm Công Dũng", "0901100004", "dung.pham@khuongviet.vn", null, null, Set.of(RoleName.SECURITY));
        createUser("bqt", pwd, "Đặng Hoàng Phúc", "0977889900", "phuc.dang@gmail.com", a0804, null, Set.of(RoleName.BOARD, RoleName.RESIDENT));
        createUser("cudan", pwd, "Nguyễn Văn Minh", "0903412678", "minh.nguyen@gmail.com", a0503, minh, Set.of(RoleName.RESIDENT));

        createFee("PQL", "Phí quản lý vận hành", FeeCalcMethod.PER_M2, new BigDecimal("12000"), "đ/m²/tháng", null, null);
        createFee("DIEN", "Tiền điện sinh hoạt", FeeCalcMethod.ELECTRIC_TIERED, new BigDecimal("1984"), "đ/kWh",
                "50:1984,50:2050,100:2380,100:2998,100:3350,0:3460", null);
        createFee("NUOC", "Tiền nước sạch", FeeCalcMethod.METERED, new BigDecimal("14500"), "đ/m³", null, null);
        createFee("XE_MAY", "Phí gửi xe máy", FeeCalcMethod.PER_VEHICLE, new BigDecimal("120000"), "đ/xe/tháng", null, VehicleType.MOTORBIKE);
        createFee("O_TO", "Phí gửi ô tô", FeeCalcMethod.PER_VEHICLE, new BigDecimal("1200000"), "đ/xe/tháng", null, VehicleType.CAR);
        createFee("RAC", "Phí vệ sinh & thu gom rác", FeeCalcMethod.FIXED, new BigDecimal("45000"), "đ/căn/tháng", null, null);

        createAmenity("Khu BBQ sân vườn", "Tầng trệt · Khu công viên nội khu", LocalTime.of(9, 0), LocalTime.of(21, 0), 3, new BigDecimal("150000"));
        createAmenity("Phòng sinh hoạt cộng đồng", "Tầng 2 · Block A", LocalTime.of(8, 0), LocalTime.of(22, 0), 4, new BigDecimal("200000"));
        createAmenity("Sân cầu lông ngoài trời", "Tầng trệt · Phía sau Block B", LocalTime.of(6, 0), LocalTime.of(21, 0), 2, new BigDecimal("80000"));

        Announcement an = new Announcement();
        an.setTitle("Chào mừng đến với Hệ thống Quản lý Chung cư Khuông Việt");
        an.setContent("Quý cư dân có thể tra cứu hóa đơn, thanh toán VNPay, gửi phản ánh và tham gia biểu quyết ngay trên Web và App.");
        an.setScope(AnnouncementScope.ALL);
        an.setPinned(true);
        an.setCreatedBy(admin);
        announcementRepo.save(an);

        DeclarationCampaign camp = new DeclarationCampaign();
        camp.setTitle("Đợt kê khai nhân khẩu định kỳ kỳ II/2026");
        camp.setDescription("Đề nghị các chủ hộ rà soát và cập nhật thông tin nhân khẩu đang cư trú tại căn hộ.");
        camp.setStartDate(LocalDate.now().minusDays(5));
        camp.setEndDate(LocalDate.now().plusDays(25));
        campaignRepo.save(camp);
    }

    private Apartment createApt(String code, Building b, int floor, BigDecimal area, int beds, ApartmentStatus st) {
        Apartment a = new Apartment();
        a.setCode(code);
        a.setBuilding(b);
        a.setFloorNumber(floor);
        a.setArea(area);
        a.setBedrooms(beds);
        a.setStatus(st);
        return apartmentRepo.save(a);
    }

    private User createUser(String username, String pwd, String name, String phone, String email,
                            Apartment apt, Resident res, Set<RoleName> roles) {
        User u = new User();
        u.setUsername(username);
        u.setPasswordHash(pwd);
        u.setFullName(name);
        u.setPhone(phone);
        u.setEmail(email);
        u.setApartment(apt);
        u.setResident(res);
        u.setRoles(roles);
        u.setEnabled(true);
        return userRepo.save(u);
    }

    private void createFee(String code, String name, FeeCalcMethod method, BigDecimal price, String unit, String tiers, VehicleType vt) {
        FeeType f = new FeeType();
        f.setCode(code);
        f.setName(name);
        f.setCalcMethod(method);
        f.setUnitPrice(price);
        f.setUnit(unit);
        f.setTiers(tiers);
        f.setVehicleType(vt);
        f.setActive(true);
        feeTypeRepo.save(f);
    }

    private void createAmenity(String name, String loc, LocalTime open, LocalTime close, int maxHours, BigDecimal price) {
        Amenity a = new Amenity();
        a.setName(name);
        a.setLocation(loc);
        a.setOpenTime(open);
        a.setCloseTime(close);
        a.setMaxHoursPerBooking(maxHours);
        a.setPricePerHour(price);
        a.setActive(true);
        amenityRepo.save(a);
    }
}
