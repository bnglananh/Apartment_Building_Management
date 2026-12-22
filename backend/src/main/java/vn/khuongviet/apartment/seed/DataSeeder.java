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
import java.time.YearMonth;
import java.util.List;
import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {
    private final BuildingRepository buildingRepo;
    private final ApartmentRepository apartmentRepo;
    private final ResidentRepository residentRepo;
    private final UserRepository userRepo;
    private final FeeTypeRepository feeTypeRepo;
    private final MeterReadingRepository meterRepo;
    private final InvoiceRepository invoiceRepo;
    private final MaintenanceRequestRepository requestRepo;
    private final VehicleRepository vehicleRepo;
    private final GuestRepository guestRepo;
    private final AmenityRepository amenityRepo;
    private final AmenityBookingRepository bookingRepo;
    private final AnnouncementRepository announcementRepo;
    private final UserNotificationRepository notificationRepo;
    private final ChatRoomRepository chatRoomRepo;
    private final ChatMessageRepository chatMessageRepo;
    private final DeclarationCampaignRepository campaignRepo;
    private final DeclarationSubmissionRepository submissionRepo;
    private final SurveyRepository surveyRepo;
    private final ElectionRepository electionRepo;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(BuildingRepository buildingRepo, ApartmentRepository apartmentRepo,
                      ResidentRepository residentRepo, UserRepository userRepo,
                      FeeTypeRepository feeTypeRepo, MeterReadingRepository meterRepo,
                      InvoiceRepository invoiceRepo, MaintenanceRequestRepository requestRepo,
                      VehicleRepository vehicleRepo, GuestRepository guestRepo,
                      AmenityRepository amenityRepo, AmenityBookingRepository bookingRepo,
                      AnnouncementRepository announcementRepo, UserNotificationRepository notificationRepo,
                      ChatRoomRepository chatRoomRepo, ChatMessageRepository chatMessageRepo,
                      DeclarationCampaignRepository campaignRepo, DeclarationSubmissionRepository submissionRepo,
                      SurveyRepository surveyRepo, ElectionRepository electionRepo,
                      PasswordEncoder passwordEncoder) {
        this.buildingRepo = buildingRepo;
        this.apartmentRepo = apartmentRepo;
        this.residentRepo = residentRepo;
        this.userRepo = userRepo;
        this.feeTypeRepo = feeTypeRepo;
        this.meterRepo = meterRepo;
        this.invoiceRepo = invoiceRepo;
        this.requestRepo = requestRepo;
        this.vehicleRepo = vehicleRepo;
        this.guestRepo = guestRepo;
        this.amenityRepo = amenityRepo;
        this.bookingRepo = bookingRepo;
        this.announcementRepo = announcementRepo;
        this.notificationRepo = notificationRepo;
        this.chatRoomRepo = chatRoomRepo;
        this.chatMessageRepo = chatMessageRepo;
        this.campaignRepo = campaignRepo;
        this.submissionRepo = submissionRepo;
        this.surveyRepo = surveyRepo;
        this.electionRepo = electionRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (buildingRepo.count() > 0) return;

        Building mainBld = saveBuilding("KV", "Chung cư Khuông Việt", 16, "341 Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM");

        // Sinh đủ 16 tầng × 14 căn = 224 căn hộ (01.01 .. 16.14)
        Apartment[][] grid = new Apartment[17][15];
        BigDecimal[] areas = {
                new BigDecimal("56.50"), new BigDecimal("68.20"), new BigDecimal("78.50"),
                new BigDecimal("92.40"), new BigDecimal("68.20"), new BigDecimal("78.50"), new BigDecimal("105.80")
        };
        for (int f = 1; f <= 16; f++) {
            for (int u = 1; u <= 14; u++) {
                String code = String.format("%02d.%02d", f, u);
                BigDecimal area = areas[(u - 1) % areas.length];
                int beds = area.compareTo(new BigDecimal("60")) < 0 ? 1 : (area.compareTo(new BigDecimal("85")) < 0 ? 2 : 3);
                ApartmentStatus st = (f == 3 && u == 2) || (f == 10 && u == 14)
                        ? ApartmentStatus.EMPTY
                        : (f == 7 && u == 11 ? ApartmentStatus.RENOVATING : ApartmentStatus.OCCUPIED);
                grid[f][u] = createApt(code, mainBld, f, area, beds, st);
            }
        }
        Apartment a0503 = grid[5][3];
        Apartment a0501 = grid[5][1];
        Apartment a0804 = grid[8][4];
        Apartment b1206 = grid[12][6];

        Resident minh = createResident(a0503, "Nguyễn Văn Minh", LocalDate.of(1988, 4, 14), "Nam", "079088001234", "0903412678", "minh.nguyen@gmail.com", "Chủ hộ", true);
        createResident(a0503, "Trần Thị Thu Trang", LocalDate.of(1990, 9, 22), "Nữ", "079190005678", "0908214900", null, "Vợ/Chồng", false);
        createResident(a0503, "Nguyễn Gia Bảo", LocalDate.of(2016, 2, 8), "Nam", null, null, null, "Con", false);
        Resident hung = createResident(a0501, "Phạm Quốc Hưng", LocalDate.of(1982, 11, 5), "Nam", "079082004512", "0912345678", null, "Chủ hộ", true);
        Resident phuc = createResident(a0804, "Đặng Hoàng Phúc", LocalDate.of(1991, 12, 2), "Nam", "079091007788", "0977889900", "phuc.dang@gmail.com", "Chủ hộ", true);
        Resident hong = createResident(b1206, "Trương Thị Hồng", LocalDate.of(1979, 5, 27), "Nữ", "079179003344", "0938661234", null, "Chủ hộ", true);

        String pwd = passwordEncoder.encode("password123");
        User admin = createUser("quanly", pwd, "Lê Thị Thu Hà", "0901100001", "ha.le@khuongviet.vn", null, null, Set.of(RoleName.ADMIN));
        createUser("ketoan", pwd, "Nguyễn Thị Mai Anh", "0901100002", "anh.nguyen@khuongviet.vn", null, null, Set.of(RoleName.ACCOUNTANT));
        User tech = createUser("kythuat", pwd, "Trần Văn Hùng", "0901100003", "hung.tran@khuongviet.vn", null, null, Set.of(RoleName.TECHNICIAN));
        createUser("baove", pwd, "Phạm Công Dũng", "0901100004", "dung.pham@khuongviet.vn", null, null, Set.of(RoleName.SECURITY));
        User bqt = createUser("bqt", pwd, "Đặng Hoàng Phúc", "0977889900", "phuc.dang@gmail.com", a0804, phuc, Set.of(RoleName.BOARD, RoleName.RESIDENT));
        User cudan = createUser("cudan", pwd, "Nguyễn Văn Minh", "0903412678", "minh.nguyen@gmail.com", a0503, minh, Set.of(RoleName.RESIDENT));
        User uHong = createUser("hong.b1206", pwd, "Trương Thị Hồng", "0938661234", null, b1206, hong, Set.of(RoleName.RESIDENT));
        createUser("hung.a0501", pwd, "Phạm Quốc Hưng", "0912345678", null, a0501, hung, Set.of(RoleName.RESIDENT));

        createFee("PQL", "Phí quản lý vận hành", FeeCalcMethod.PER_M2, new BigDecimal("12000"), "đ/m²/tháng", null, null);
        createFee("DIEN", "Tiền điện sinh hoạt", FeeCalcMethod.ELECTRIC_TIERED, new BigDecimal("1984"), "đ/kWh",
                "50:1984,50:2050,100:2380,100:2998,100:3350,0:3460", null);
        createFee("NUOC", "Tiền nước sạch", FeeCalcMethod.METERED, new BigDecimal("14500"), "đ/m³", null, null);
        createFee("XE_MAY", "Phí gửi xe máy", FeeCalcMethod.PER_VEHICLE, new BigDecimal("120000"), "đ/xe/tháng", null, VehicleType.MOTORBIKE);
        createFee("O_TO", "Phí gửi ô tô", FeeCalcMethod.PER_VEHICLE, new BigDecimal("1200000"), "đ/xe/tháng", null, VehicleType.CAR);
        createFee("RAC", "Phí vệ sinh & thu gom rác", FeeCalcMethod.FIXED, new BigDecimal("45000"), "đ/căn/tháng", null, null);

        String period = YearMonth.now().toString();
        saveMeter(a0503, period, MeterType.ELECTRIC, 1240, 1460);
        saveMeter(a0503, period, MeterType.WATER, 312, 328);
        saveMeter(a0804, period, MeterType.ELECTRIC, 2100, 2380);
        saveMeter(a0804, period, MeterType.WATER, 405, 422);
        saveMeter(b1206, period, MeterType.ELECTRIC, 980, 1140);
        saveMeter(b1206, period, MeterType.WATER, 190, 204);

        // Hóa đơn mẫu
        saveInvoice(a0503, period, InvoiceStatus.UNPAID, LocalDate.now().plusDays(8), null, null,
                new BigDecimal("2918450"));
        saveInvoice(a0503, YearMonth.now().minusMonths(1).toString(), InvoiceStatus.PAID, LocalDate.now().minusDays(15),
                LocalDateTime.now().minusDays(18), "VNPAY", new BigDecimal("2745000"));
        saveInvoice(a0804, period, InvoiceStatus.PAID, LocalDate.now().plusDays(8), LocalDateTime.now().minusDays(1),
                "BANK_TRANSFER", new BigDecimal("3520000"));
        saveInvoice(b1206, YearMonth.now().minusMonths(1).toString(), InvoiceStatus.OVERDUE, LocalDate.now().minusDays(10),
                null, null, new BigDecimal("1890000"));

        // Phản ánh
        saveRequest(a0503, cudan, "Rò rỉ nước dưới chậu rửa bếp", "Ống thoát nước dưới bồn rửa có nước nhỏ giọt khi xả mạnh.", "Nước", RequestStatus.ASSIGNED, tech, "Kỹ thuật sẽ kiểm tra trong chiều nay.");
        saveRequest(b1206, uHong, "Thang máy số 2 kêu lạ", "Khi dừng tầng 12 có tiếng rít nhẹ ở cửa thang.", "Thang máy", RequestStatus.NEW, null, null);
        saveRequest(a0503, cudan, "Thay bóng đèn hành lang trước căn", "Đèn cảm biến hành lang chập chờn vào buổi tối.", "Điện", RequestStatus.DONE, tech, "Đã thay bóng LED mới.");

        // Xe
        saveVehicle(a0503, VehicleType.MOTORBIKE, "59P2-481.29", "Honda SH 150i", "Trắng", "Nguyễn Văn Minh", "KV-M-0218", VehicleStatus.APPROVED, null);
        saveVehicle(a0503, VehicleType.CAR, "51K-712.88", "Mazda CX-5", "Đỏ", "Nguyễn Văn Minh", "KV-C-0045", VehicleStatus.APPROVED, null);
        saveVehicle(a0503, VehicleType.ELECTRIC_BIKE, "59MĐ1-092.14", "VinFast Klara S", "Xanh rêu", "Trần Thị Thu Trang", null, VehicleStatus.PENDING, null);
        saveVehicle(b1206, VehicleType.MOTORBIKE, "59T1-903.44", "Honda Vision", "Đen nhám", "Trương Thị Hồng", null, VehicleStatus.PENDING, null);

        // Khách
        saveGuest(a0503, cudan, "Lê Hoàng Nam", "079087004411", "0909123456", "59P1-223.18", LocalDate.now(), "Người thân ghé thăm", GuestStatus.CHECKED_IN);
        saveGuest(a0503, cudan, "Phạm Minh Tuấn", null, "0913778221", null, LocalDate.now(), "Giao lắp máy lọc nước", GuestStatus.REGISTERED);
        saveGuest(b1206, uHong, "Nguyễn Thị Lan", "079184009912", "0932441889", null, LocalDate.now(), "Khách gia đình", GuestStatus.REGISTERED);

        // Tiện ích & lịch đặt
        Amenity bbq = createAmenity("Khu BBQ sân vườn", "Không gian nướng ngoài trời cho tối đa 15 người.", "Tầng trệt · Khu công viên nội khu", LocalTime.of(9, 0), LocalTime.of(21, 0), 3, new BigDecimal("150000"));
        Amenity hall = createAmenity("Phòng sinh hoạt cộng đồng", "Phòng điều hòa phục vụ họp nhóm, sinh nhật, sức chứa 40 khách.", "Tầng 2 · Chung cư Khuông Việt", LocalTime.of(8, 0), LocalTime.of(22, 0), 4, new BigDecimal("200000"));
        createAmenity("Sân cầu lông ngoài trời", "Sân tiêu chuẩn có đèn chiếu sáng buổi tối.", "Tầng trệt · Khuôn viên sau", LocalTime.of(6, 0), LocalTime.of(21, 0), 2, new BigDecimal("80000"));

        AmenityBooking bk = new AmenityBooking();
        bk.setAmenity(bbq);
        bk.setApartment(a0503);
        bk.setUser(cudan);
        bk.setBookingDate(LocalDate.now());
        bk.setStartTime(LocalTime.of(18, 0));
        bk.setEndTime(LocalTime.of(20, 0));
        bk.setStatus(BookingStatus.CONFIRMED);
        bk.setNote("Tiệc gia đình");
        bookingRepo.save(bk);

        AmenityBooking bk2 = new AmenityBooking();
        bk2.setAmenity(hall);
        bk2.setApartment(b1206);
        bk2.setUser(uHong);
        bk2.setBookingDate(LocalDate.now());
        bk2.setStartTime(LocalTime.of(14, 0));
        bk2.setEndTime(LocalTime.of(16, 0));
        bk2.setStatus(BookingStatus.CONFIRMED);
        bk2.setNote("Họp CLB dưỡng sinh");
        bookingRepo.save(bk2);

        // Thông báo
        saveAnnouncement("Lịch bảo trì định kỳ thang máy",
                "Ban quản lý thông báo bảo trì thang máy số 1 & 2 vào sáng thứ Bảy từ 08:30 đến 11:30.",
                AnnouncementScope.ALL, mainBld, null, null, admin, true);
        saveAnnouncement("Mở đợt kê khai nhân khẩu định kỳ kỳ II/2026",
                "Đề nghị các chủ hộ kiểm tra và cập nhật danh sách nhân khẩu đang cư trú tại căn hộ trước ngày 31/12/2026.",
                AnnouncementScope.ALL, null, null, null, bqt, true);

        UserNotification n1 = new UserNotification();
        n1.setUser(cudan);
        n1.setTitle("Có hóa đơn mới kỳ " + period);
        n1.setBody("Hóa đơn căn 05.03 đã phát hành. Vui lòng thanh toán trước hạn.");
        n1.setNotifType("INVOICE");
        notificationRepo.save(n1);

        UserNotification n2 = new UserNotification();
        n2.setUser(admin);
        n2.setTitle("Kê khai mới chờ duyệt");
        n2.setBody("Căn 05.03 · Nguyễn Văn Minh vừa nộp bản kê khai nhân khẩu.");
        n2.setNotifType("DECLARATION");
        notificationRepo.save(n2);

        // Chat rooms & messages
        ChatRoom rBldA = saveRoom(RoomType.BUILDING, "Kênh chung Khuông Việt", mainBld, null, null);
        ChatRoom rFloor5 = saveRoom(RoomType.FLOOR, "Nhóm tầng 5", mainBld, 5, null);
        ChatRoom rSup = saveRoom(RoomType.SUPPORT, "Hỗ trợ · 05.03", null, null, cudan);
        saveMsg(rBldA, bqt, "Kính chào quý cư dân Khuông Việt. Lịch bảo trì thang máy diễn ra sáng thứ Bảy tuần này.");
        saveMsg(rFloor5, cudan, "Chào cả tầng 5, tối nay có nhà nào đặt giao hàng chung không ạ?");
        saveMsg(rSup, cudan, "Nhờ BQL kiểm tra giúp thẻ gửi xe điện căn 05.03 ạ.");
        saveMsg(rSup, admin, "BQL đã tiếp nhận hồ sơ, tổ bảo vệ sẽ duyệt trong hôm nay ạ.");

        // Đợt kê khai & 1 bản nộp mẫu
        DeclarationCampaign camp = new DeclarationCampaign();
        camp.setTitle("Đợt kê khai nhân khẩu định kỳ kỳ II/2026");
        camp.setDescription("Đề nghị các chủ hộ rà soát và cập nhật thông tin nhân khẩu đang cư trú tại căn hộ.");
        camp.setStartDate(LocalDate.now().minusDays(5));
        camp.setEndDate(LocalDate.now().plusDays(25));
        camp = campaignRepo.save(camp);

        DeclarationSubmission sub = new DeclarationSubmission();
        sub.setCampaign(camp);
        sub.setApartment(a0503);
        sub.setSubmittedBy(cudan);
        sub.setContactPhone("0903412678");
        sub.setNote("Cập nhật thêm bà nội lên ở cùng gia đình.");
        sub.setStatus(DeclarationStatus.SUBMITTED);
        sub.setPayload("""
                [
                  {"id":1,"fullName":"Nguyễn Văn Minh","dateOfBirth":"1988-04-14","gender":"Nam","idNumber":"079088001234","phone":"0903412678","relation":"Chủ hộ","householdHead":true},
                  {"id":2,"fullName":"Trần Thị Thu Trang","dateOfBirth":"1990-09-22","gender":"Nữ","idNumber":"079190005678","phone":"0908214900","relation":"Vợ/Chồng","householdHead":false},
                  {"id":3,"fullName":"Nguyễn Gia Bảo","dateOfBirth":"2016-02-08","gender":"Nam","relation":"Con","householdHead":false},
                  {"fullName":"Lê Thị Mai","dateOfBirth":"1960-05-10","gender":"Nữ","idNumber":"079160004455","relation":"Bố/Mẹ","householdHead":false}
                ]
                """);
        submissionRepo.save(sub);

        // Khảo sát mẫu
        Survey sv = new Survey();
        sv.setTitle("Khảo sát chất lượng dịch vụ vệ sinh & an ninh quý IV/2026");
        sv.setDescription("Ý kiến của quý cư dân giúp Ban quản trị đánh giá đơn vị vận hành.");
        sv.setStartAt(LocalDateTime.now().minusDays(2));
        sv.setEndAt(LocalDateTime.now().plusDays(10));
        sv.setAnonymous(true);
        sv.setCreatedBy(bqt);

        SurveyQuestion q1 = new SurveyQuestion();
        q1.setSurvey(sv);
        q1.setContent("Mức độ hài lòng của bạn về vệ sinh hành lang & hầm xe?");
        q1.setQuestionType(QuestionType.SINGLE);
        q1.setRequired(true);
        q1.setOrderIndex(0);
        int idx = 0;
        for (String optText : List.of("Rất hài lòng", "Hài lòng", "Bình thường", "Chưa hài lòng")) {
            SurveyOption o = new SurveyOption();
            o.setQuestion(q1);
            o.setContent(optText);
            o.setOrderIndex(idx++);
            q1.getOptions().add(o);
        }
        sv.getQuestions().add(q1);

        SurveyQuestion q2 = new SurveyQuestion();
        q2.setSurvey(sv);
        q2.setContent("Đề xuất khác gửi Ban quản trị");
        q2.setQuestionType(QuestionType.TEXT);
        q2.setRequired(false);
        q2.setOrderIndex(1);
        sv.getQuestions().add(q2);
        surveyRepo.save(sv);

        // Cuộc bầu cử BQT đang mở
        Election el = new Election();
        el.setTitle("Bầu ban quản trị nhiệm kỳ 2027–2029");
        el.setDescription("Mỗi căn hộ có 1 phiếu bầu (do chủ hộ thực hiện), chọn tối đa 2 ứng viên.");
        el.setStartAt(LocalDateTime.now().minusDays(1));
        el.setEndAt(LocalDateTime.now().plusDays(5));
        el.setSeats(2);
        el.setStatus(ElectionStatus.OPEN);
        addCand(el, bqt, "Kỹ sư xây dựng, 5 năm kinh nghiệm quản lý vận hành tòa nhà.");
        addCand(el, uHong, "Kế toán trưởng, mong muốn minh bạch quỹ bảo trì chung cư.");
        addCand(el, cudan, "Cư dân tầng 5, quan tâm an ninh PCCC và cảnh quan nội khu.");
        electionRepo.save(el);
    }

    private Building saveBuilding(String code, String name, int floors, String address) {
        Building b = new Building();
        b.setCode(code);
        b.setName(name);
        b.setTotalFloors(floors);
        b.setAddress(address);
        return buildingRepo.save(b);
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

    private Resident createResident(Apartment apt, String name, LocalDate dob, String gender, String idNo,
                                    String phone, String email, String rel, boolean head) {
        Resident r = new Resident();
        r.setApartment(apt);
        r.setFullName(name);
        r.setDateOfBirth(dob);
        r.setGender(gender);
        r.setIdNumber(idNo);
        r.setPhone(phone);
        r.setEmail(email);
        r.setRelation(rel);
        r.setHouseholdHead(head);
        r.setMoveInDate(LocalDate.of(2023, 6, 1));
        return residentRepo.save(r);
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

    private void saveMeter(Apartment apt, String period, MeterType type, int oldIdx, int newIdx) {
        MeterReading m = new MeterReading();
        m.setApartment(apt);
        m.setBillingPeriod(period);
        m.setMeterType(type);
        m.setOldIndex(oldIdx);
        m.setNewIndex(newIdx);
        meterRepo.save(m);
    }

    private void saveInvoice(Apartment apt, String period, InvoiceStatus st, LocalDate due, LocalDateTime paidAt, String method, BigDecimal total) {
        Invoice inv = new Invoice();
        inv.setApartment(apt);
        inv.setBillingPeriod(period);
        inv.setStatus(st);
        inv.setDueDate(due);
        inv.setPaidAt(paidAt);
        inv.setPaymentMethod(method);
        inv.setTotalAmount(total);

        InvoiceItem it1 = new InvoiceItem();
        it1.setInvoice(inv);
        it1.setFeeName("Phí quản lý vận hành");
        it1.setDescription(apt.getArea() + " m² × 12.000 đ");
        it1.setQuantity(apt.getArea());
        it1.setUnitPrice(new BigDecimal("12000"));
        BigDecimal pql = apt.getArea().multiply(new BigDecimal("12000"));
        it1.setAmount(pql);
        inv.getItems().add(it1);

        InvoiceItem it2 = new InvoiceItem();
        it2.setInvoice(inv);
        it2.setFeeName("Điện, nước & gửi xe");
        it2.setDescription("Tổng hợp các khoản dịch vụ kỳ " + period);
        it2.setQuantity(BigDecimal.ONE);
        BigDecimal rest = total.subtract(pql).max(BigDecimal.ZERO);
        it2.setUnitPrice(rest);
        it2.setAmount(rest);
        inv.getItems().add(it2);

        invoiceRepo.save(inv);
    }

    private void saveRequest(Apartment apt, User by, String title, String desc, String cat, RequestStatus st, User assignee, String note) {
        MaintenanceRequest r = new MaintenanceRequest();
        r.setApartment(apt);
        r.setCreatedBy(by);
        r.setTitle(title);
        r.setDescription(desc);
        r.setCategory(cat);
        r.setStatus(st);
        r.setAssignee(assignee);
        r.setStaffNote(note);
        if (st == RequestStatus.DONE) r.setCompletedAt(LocalDateTime.now().minusDays(1));
        requestRepo.save(r);
    }

    private void saveVehicle(Apartment apt, VehicleType type, String plate, String brand, String color, String owner, String card, VehicleStatus st, String reason) {
        Vehicle v = new Vehicle();
        v.setApartment(apt);
        v.setVehicleType(type);
        v.setPlateNumber(plate);
        v.setBrand(brand);
        v.setColor(color);
        v.setOwnerName(owner);
        v.setCardNumber(card);
        v.setStatus(st);
        v.setRejectReason(reason);
        vehicleRepo.save(v);
    }

    private void saveGuest(Apartment apt, User by, String name, String idNo, String phone, String plate, LocalDate date, String note, GuestStatus st) {
        Guest g = new Guest();
        g.setApartment(apt);
        g.setRegisteredBy(by);
        g.setFullName(name);
        g.setIdNumber(idNo);
        g.setPhone(phone);
        g.setPlateNumber(plate);
        g.setVisitDate(date);
        g.setNote(note);
        g.setStatus(st);
        if (st == GuestStatus.CHECKED_IN) g.setCheckInAt(LocalDateTime.now().minusHours(1));
        guestRepo.save(g);
    }

    private Amenity createAmenity(String name, String desc, String loc, LocalTime open, LocalTime close, int maxHours, BigDecimal price) {
        Amenity a = new Amenity();
        a.setName(name);
        a.setDescription(desc);
        a.setLocation(loc);
        a.setOpenTime(open);
        a.setCloseTime(close);
        a.setMaxHoursPerBooking(maxHours);
        a.setPricePerHour(price);
        a.setActive(true);
        return amenityRepo.save(a);
    }

    private void saveAnnouncement(String title, String content, AnnouncementScope scope, Building b, Integer floor, Apartment apt, User by, boolean pinned) {
        Announcement a = new Announcement();
        a.setTitle(title);
        a.setContent(content);
        a.setScope(scope);
        a.setBuilding(b);
        a.setFloorNumber(floor);
        a.setApartment(apt);
        a.setCreatedBy(by);
        a.setPinned(pinned);
        announcementRepo.save(a);
    }

    private ChatRoom saveRoom(RoomType type, String name, Building b, Integer floor, User sup) {
        ChatRoom r = new ChatRoom();
        r.setRoomType(type);
        r.setName(name);
        r.setBuilding(b);
        r.setFloorNumber(floor);
        r.setSupportUser(sup);
        r.setLastMessageAt(LocalDateTime.now());
        return chatRoomRepo.save(r);
    }

    private void saveMsg(ChatRoom room, User sender, String content) {
        ChatMessage m = new ChatMessage();
        m.setRoom(room);
        m.setSender(sender);
        m.setContent(content);
        chatMessageRepo.save(m);
    }

    private void addCand(Election el, User u, String bio) {
        ElectionCandidate c = new ElectionCandidate();
        c.setElection(el);
        c.setUser(u);
        c.setBio(bio);
        el.getCandidates().add(c);
    }
}
