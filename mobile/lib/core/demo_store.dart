import 'package:flutter/foundation.dart';

import 'models.dart';

/// Kho dữ liệu mẫu trong bộ nhớ, đổi được khi thao tác (gửi phản ánh, đặt tiện ích, chat, bỏ phiếu).
/// Thay bằng service gọi API khi có backend.
abstract final class DemoStore {
  static DateTime _ago(Duration d) => DateTime.now().subtract(d);

  // ── Phản ánh ──
  static final requests = ValueNotifier<List<MaintenanceRequest>>([
    MaintenanceRequest(
      code: 'PA-0142',
      title: 'Vòi sen phòng tắm rò nước',
      description: 'Vòi sen phòng tắm chính rò nước ở khớp nối, nước chảy liên tục kể cả khi đã khóa.',
      category: RequestCategory.water,
      assignee: 'Trần Quốc Bảo · Kỹ thuật',
      history: [
        RequestEvent(RequestStatus.newly, _ago(const Duration(days: 1, hours: 3))),
        RequestEvent(
          RequestStatus.assigned,
          _ago(const Duration(days: 1, hours: 1)),
          'Giao cho kỹ thuật viên Trần Quốc Bảo',
        ),
        RequestEvent(
          RequestStatus.inProgress,
          _ago(const Duration(hours: 2)),
          'Đã kiểm tra, cần thay gioăng cao su. Hẹn xử lý 16:00 hôm nay.',
        ),
      ],
    ),
    MaintenanceRequest(
      code: 'PA-0137',
      title: 'Đèn hành lang tầng 5 không sáng',
      description: 'Hai bóng đèn hành lang gần thang máy số 2 tầng 5 không sáng từ tối qua.',
      category: RequestCategory.electric,
      assignee: 'Lê Văn Hùng · Kỹ thuật',
      rating: 5,
      history: [
        RequestEvent(RequestStatus.newly, _ago(const Duration(days: 6))),
        RequestEvent(
          RequestStatus.assigned,
          _ago(const Duration(days: 6)),
          'Giao cho kỹ thuật viên Lê Văn Hùng',
        ),
        RequestEvent(RequestStatus.inProgress, _ago(const Duration(days: 5, hours: 20))),
        RequestEvent(RequestStatus.done, _ago(const Duration(days: 5, hours: 18)), 'Đã thay 2 bóng LED mới.'),
      ],
    ),
  ]);

  static int _requestSeq = 143;

  static void addRequest({
    required String title,
    required String description,
    required RequestCategory category,
    required List<String> imagePaths,
  }) {
    final r = MaintenanceRequest(
      code: 'PA-0${_requestSeq++}',
      title: title,
      description: description,
      category: category,
      imagePaths: imagePaths,
      history: [RequestEvent(RequestStatus.newly, DateTime.now())],
    );
    requests.value = [r, ...requests.value];
  }

  static void updateRequest(MaintenanceRequest updated) {
    requests.value = [for (final r in requests.value) r.code == updated.code ? updated : r];
  }

  // ── Tiện ích ──
  static const amenities = [
    Amenity(
      id: 'gym',
      name: 'Phòng gym',
      location: 'Tầng 3 · Block A',
      openHour: 5,
      closeHour: 22,
      maxHours: 2,
      pricePerHour: 0,
    ),
    Amenity(
      id: 'pool',
      name: 'Hồ bơi',
      location: 'Tầng 4 · Khu tiện ích',
      openHour: 6,
      closeHour: 21,
      maxHours: 2,
      pricePerHour: 0,
    ),
    Amenity(
      id: 'bbq',
      name: 'Khu BBQ sân thượng',
      location: 'Sân thượng · Block B',
      openHour: 16,
      closeHour: 22,
      maxHours: 3,
      pricePerHour: 150000,
    ),
    Amenity(
      id: 'library',
      name: 'Phòng đọc sách',
      location: 'Tầng 2 · Block A',
      openHour: 8,
      closeHour: 21,
      maxHours: 4,
      pricePerHour: 0,
    ),
  ];

  static final bookings = ValueNotifier<List<AmenityBooking>>([]);

  /// Giờ bắt đầu đã có người đặt (dữ liệu mẫu, sinh ổn định theo tiện ích + ngày).
  static Set<int> takenHours(Amenity a, DateTime day) {
    final seed = a.id.codeUnits.fold<int>(0, (s, c) => s + c) + day.day * 7;
    final taken = <int>{};
    for (var h = a.openHour; h < a.closeHour; h++) {
      if ((h * 13 + seed) % 5 == 0) taken.add(h);
    }
    for (final b in bookings.value) {
      if (b.amenity.id == a.id && _sameDay(b.date, day)) {
        for (var h = b.startHour; h < b.endHour; h++) {
          taken.add(h);
        }
      }
    }
    return taken;
  }

  static void addBooking(AmenityBooking b) => bookings.value = [...bookings.value, b];

  static void cancelBooking(AmenityBooking b) => bookings.value = [
    for (final x in bookings.value)
      if (!identical(x, b)) x,
  ];

  static bool _sameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;

  // ── Chat ──
  static const rooms = [
    ChatRoom(
      id: 'building-a',
      type: ChatRoomType.building,
      name: 'Kênh Block A',
      description: 'Thông tin chính thức từ ban quản trị',
    ),
    ChatRoom(
      id: 'floor-a5',
      type: ChatRoomType.floor,
      name: 'Tầng 5 · Block A',
      description: 'Cư dân cùng tầng',
      unread: 3,
    ),
    ChatRoom(
      id: 'support',
      type: ChatRoomType.support,
      name: 'Ban quản lý',
      description: 'Hỗ trợ riêng cho căn A-05.03',
    ),
  ];

  static final messages = <String, ValueNotifier<List<ChatMessage>>>{
    'building-a': ValueNotifier([
      ChatMessage(
        sender: 'Ban quản trị',
        fromBoard: true,
        at: _ago(const Duration(days: 2, hours: 4)),
        content:
            'Kính gửi cư dân Block A: hệ thống PCCC sẽ được kiểm tra định kỳ vào sáng thứ Năm. Chuông báo có thể kêu ngắt quãng trong 15 phút.',
      ),
      ChatMessage(
        sender: 'Ban quản trị',
        fromBoard: true,
        at: _ago(const Duration(hours: 6)),
        content: 'Thang máy số 2 tạm ngưng từ 8:00 đến 11:30 ngày 05/12 để bảo trì. Mong cư dân thông cảm.',
      ),
    ]),
    'floor-a5': ValueNotifier([
      ChatMessage(
        sender: 'Phạm Thu Hà · A-05.07',
        at: _ago(const Duration(hours: 3)),
        content: 'Nhà mình có nhận giúp một bưu kiện của căn 05.03 nhé, lúc nào tiện qua lấy ạ.',
      ),
      ChatMessage(
        sender: 'Nguyễn Văn Minh',
        mine: true,
        at: _ago(const Duration(hours: 2, minutes: 40)),
        content: 'Cảm ơn chị Hà, tối nay khoảng 19:00 em qua lấy ạ.',
      ),
      ChatMessage(
        sender: 'Đỗ Minh Khoa · A-05.01',
        at: _ago(const Duration(minutes: 25)),
        content: 'Cuối tuần tầng mình có ai đi họp cư dân không, mình đi chung cho vui.',
      ),
    ]),
    'support': ValueNotifier([
      ChatMessage(
        sender: 'Ban quản lý',
        fromBoard: true,
        at: _ago(const Duration(days: 1)),
        content:
            'Chào anh Minh, phản ánh PA-0142 đã được giao cho kỹ thuật viên. Anh cần hỗ trợ thêm gì cứ nhắn tại đây ạ.',
      ),
    ]),
  };

  static void send(String roomId, String content) {
    final n = messages[roomId]!;
    n.value = [
      ...n.value,
      ChatMessage(sender: 'Nguyễn Văn Minh', mine: true, at: DateTime.now(), content: content),
    ];
  }

  // ── Bầu cử ──
  static final election = Election(
    title: 'Bầu ban quản trị nhiệm kỳ 2027⁠–⁠2029', // ⁠: không ngắt dòng quanh dấu gạch
    description: 'Mỗi căn hộ một phiếu, do chủ hộ bỏ. Chọn tối đa 3 ứng viên.',
    startAt: _ago(const Duration(days: 1)),
    endAt: DateTime.now().add(const Duration(days: 2, hours: 5, minutes: 12)),
    seats: 3,
    candidates: const [
      Candidate(
        id: 'c1',
        name: 'Võ Thị Thanh Tâm',
        apartment: 'A-12.04',
        bio:
            'Kế toán trưởng, 8 năm sống tại Khuông Việt. Ưu tiên minh bạch thu chi quỹ bảo trì và công khai báo cáo hằng quý.',
      ),
      Candidate(
        id: 'c2',
        name: 'Huỳnh Đức Thịnh',
        apartment: 'B-08.11',
        bio:
            'Kỹ sư xây dựng. Đề xuất lập kế hoạch bảo trì thang máy và chống thấm tầng hầm theo lộ trình 3 năm.',
      ),
      Candidate(
        id: 'c3',
        name: 'Ngô Bảo Ngọc',
        apartment: 'A-03.02',
        bio: 'Giáo viên tiểu học. Muốn mở rộng sân chơi trẻ em và tổ chức sinh hoạt cộng đồng định kỳ.',
      ),
      Candidate(
        id: 'c4',
        name: 'Trương Minh Quân',
        apartment: 'B-15.06',
        bio: 'Chủ doanh nghiệp nhỏ. Tập trung vào an ninh: camera hành lang, quản lý thẻ ra vào và khách.',
      ),
      Candidate(
        id: 'c5',
        name: 'Lý Hoàng Yến',
        apartment: 'A-09.10',
        bio: 'Luật sư. Hỗ trợ cư dân về nội quy, hợp đồng dịch vụ và quyền lợi khi có tranh chấp.',
      ),
    ],
  );

  static final votes = ValueNotifier<Map<String, int>>({'c1': 86, 'c2': 74, 'c3': 51, 'c4': 63, 'c5': 40});
  static final totalBallots = ValueNotifier<int>(142);
  static const totalApartments = 320;

  /// Lựa chọn của căn hộ này; null = chưa bỏ phiếu.
  static final myBallot = ValueNotifier<Set<String>?>(null);

  static void vote(Set<String> candidateIds) {
    myBallot.value = candidateIds;
    votes.value = {
      for (final e in votes.value.entries) e.key: e.value + (candidateIds.contains(e.key) ? 1 : 0),
    };
    totalBallots.value++;
  }

  /// Giả lập phiếu của căn khác đến realtime (thay bằng STOMP /topic/elections/{id}).
  static void simulateIncomingBallot(int seed) {
    final ids = election.candidates.map((c) => c.id).toList();
    final pick = {ids[seed % ids.length], ids[(seed * 3 + 1) % ids.length]};
    votes.value = {for (final e in votes.value.entries) e.key: e.value + (pick.contains(e.key) ? 1 : 0)};
    totalBallots.value++;
  }

  static String _id() => DateTime.now().microsecondsSinceEpoch.toRadixString(36);

  // ── Xe ──
  static final vehicles = ValueNotifier<List<Vehicle>>([
    Vehicle(
      id: 'v1',
      type: VehicleType.car,
      plate: '51K-482.19',
      brand: 'Mazda CX-5',
      color: 'Trắng',
      status: VehicleStatus.approved,
      cardNumber: 'OT-0418',
      registeredAt: DateTime(2025, 3, 14),
    ),
    Vehicle(
      id: 'v2',
      type: VehicleType.motorbike,
      plate: '59X3-214.67',
      brand: 'Honda Vision',
      color: 'Đỏ đô',
      status: VehicleStatus.approved,
      cardNumber: 'XM-1182',
      registeredAt: DateTime(2025, 3, 14),
    ),
    Vehicle(
      id: 'v3',
      type: VehicleType.electricBike,
      plate: '59MĐ1-038.52',
      brand: 'VinFast Evo200',
      color: 'Xanh rêu',
      status: VehicleStatus.rejected,
      rejectReason: 'Ảnh cà vẹt bị mờ, không đọc được số khung. Vui lòng đăng ký lại kèm ảnh rõ nét.',
      registeredAt: _ago(const Duration(days: 4)),
    ),
  ]);

  static void addVehicle({
    required VehicleType type,
    required String? plate,
    required String brand,
    required String color,
  }) {
    // TODO: POST /api/vehicles
    vehicles.value = [
      Vehicle(
        id: _id(),
        type: type,
        plate: plate,
        brand: brand,
        color: color,
        status: VehicleStatus.pending,
        registeredAt: DateTime.now(),
      ),
      ...vehicles.value,
    ];
  }

  /// Rút đăng ký đang chờ duyệt hoặc bị từ chối.
  static void removeVehicle(Vehicle v) => vehicles.value = [
    for (final x in vehicles.value)
      if (x.id != v.id) x,
  ];

  // ── Khách ──
  static DateTime _dayOffset(int days, [int hour = 0, int minute = 0]) {
    final n = DateTime.now();
    return DateTime(n.year, n.month, n.day + days, hour, minute);
  }

  static final guests = ValueNotifier<List<Guest>>([
    Guest(
      id: 'g1',
      name: 'Trần Thị Mai',
      phone: '0912 334 581',
      idNumber: '079188004512',
      visitDate: _dayOffset(0),
      status: GuestStatus.checkedIn,
      checkInAt: _ago(const Duration(minutes: 18)),
      note: 'Mẹ vợ, ở lại đến chiều',
    ),
    Guest(
      id: 'g2',
      name: 'Lê Hoàng Phúc',
      phone: '0938 120 774',
      plate: '51H-226.03',
      visitDate: _dayOffset(2),
      status: GuestStatus.registered,
      note: 'Thợ lắp máy lọc nước',
    ),
    Guest(
      id: 'g3',
      name: 'Phạm Quốc Việt',
      phone: '0987 552 109',
      visitDate: _dayOffset(-3),
      status: GuestStatus.checkedOut,
      checkInAt: _dayOffset(-3, 18, 30),
      checkOutAt: _dayOffset(-3, 21, 45),
    ),
    Guest(
      id: 'g4',
      name: 'Đặng Thùy Linh',
      phone: '0903 771 245',
      visitDate: _dayOffset(-8),
      status: GuestStatus.cancelled,
    ),
  ]);

  static void addGuest({
    required String name,
    required String phone,
    required DateTime visitDate,
    String? idNumber,
    String? plate,
    String? note,
  }) {
    // TODO: POST /api/guests — bảo vệ nhận realtime để đối chiếu khi khách đến
    guests.value = [
      Guest(
        id: _id(),
        name: name,
        phone: phone,
        visitDate: visitDate,
        status: GuestStatus.registered,
        idNumber: idNumber,
        plate: plate,
        note: note,
      ),
      ...guests.value,
    ];
  }

  static void cancelGuest(Guest g) =>
      guests.value = [for (final x in guests.value) x.id == g.id ? x.withStatus(GuestStatus.cancelled) : x];

  // ── Khảo sát ──
  static final surveys = [
    Survey(
      id: 'sv-2026',
      title: 'Chất lượng dịch vụ năm 2026',
      description:
          'Đánh giá của cư dân giúp ban quản lý lập kế hoạch cải thiện dịch vụ năm 2027. Khoảng 3 phút.',
      deadline: DateTime(2026, 12, 20, 23, 59),
      responses: 187,
      anonymous: true,
      questions: const [
        SurveyQuestion(
          id: 'q1',
          text: 'Bạn đánh giá chung chất lượng dịch vụ quản lý năm nay thế nào?',
          type: QuestionType.single,
          options: ['Rất hài lòng', 'Hài lòng', 'Bình thường', 'Chưa hài lòng'],
        ),
        SurveyQuestion(
          id: 'q2',
          text: 'Những dịch vụ nào bạn thấy cần cải thiện nhất?',
          type: QuestionType.multiple,
          options: [
            'Vệ sinh khu chung',
            'An ninh, bảo vệ',
            'Thang máy',
            'Bãi giữ xe',
            'Tiện ích (gym, hồ bơi)',
          ],
        ),
        SurveyQuestion(
          id: 'q3',
          text: 'Thời gian xử lý phản ánh có đáp ứng mong đợi của bạn?',
          type: QuestionType.single,
          options: ['Nhanh hơn mong đợi', 'Đúng mong đợi', 'Chậm hơn mong đợi', 'Chưa từng gửi phản ánh'],
        ),
        SurveyQuestion(
          id: 'q4',
          text: 'Góp ý khác cho ban quản lý',
          type: QuestionType.text,
          required: false,
        ),
      ],
    ),
    Survey(
      id: 'sv-ev',
      title: 'Lắp trạm sạc xe điện tại hầm B2',
      description: 'Lấy ý kiến về việc lắp 12 trụ sạc xe điện, chi phí lấy từ quỹ bảo trì.',
      deadline: DateTime(2026, 12, 12, 23, 59),
      responses: 96,
      questions: const [
        SurveyQuestion(
          id: 'q1',
          text: 'Bạn có đồng ý lắp trạm sạc xe điện tại hầm B2?',
          type: QuestionType.single,
          options: ['Đồng ý', 'Không đồng ý', 'Chưa có ý kiến'],
        ),
        SurveyQuestion(
          id: 'q2',
          text: 'Nếu có trạm sạc, hộ bạn sẽ dùng cho loại xe nào?',
          type: QuestionType.multiple,
          options: ['Ô tô điện', 'Xe máy điện', 'Xe đạp điện', 'Không sử dụng'],
        ),
      ],
    ),
    Survey(
      id: 'sv-tet',
      title: 'Trang trí Tết và tiệc tất niên cư dân',
      description: 'Chọn chủ đề trang trí sảnh và hình thức tổ chức tất niên.',
      deadline: DateTime(2026, 11, 25, 23, 59),
      responses: 214,
      questions: const [
        SurveyQuestion(
          id: 'q1',
          text: 'Chủ đề trang trí sảnh',
          type: QuestionType.single,
          options: ['Hoa mai vàng', 'Hoa đào', 'Phố cổ đèn lồng'],
        ),
      ],
    ),
  ];

  /// Khảo sát căn hộ này đã gửi → thời điểm gửi.
  static final surveyResponses = ValueNotifier<Map<String, DateTime>>({
    'sv-tet': DateTime(2026, 11, 20, 21, 3),
  });

  static void submitSurvey(String surveyId, Map<String, Object> answers) {
    // TODO: POST /api/surveys/{id}/responses
    surveyResponses.value = {...surveyResponses.value, surveyId: DateTime.now()};
  }

  // ── Kê khai nhân khẩu ──
  static final declarationCampaign = DeclarationCampaign(
    title: 'Kê khai nhân khẩu kỳ II/2026',
    description: 'Cập nhật thành viên đang cư trú thực tế tại căn hộ. Thành viên từ 14 tuổi cần có số CCCD.',
    openFrom: DateTime(2026, 11, 25),
    openTo: DateTime(2027, 1, 1),
  );

  /// Hồ sơ hộ đang lưu (lần duyệt gần nhất).
  static final household = [
    HouseholdMember(
      id: 'm1',
      fullName: 'Nguyễn Văn Minh',
      birthDate: DateTime(1988, 4, 12),
      relation: Relation.owner,
      idNumber: '079088001234',
    ),
    HouseholdMember(
      id: 'm2',
      fullName: 'Phạm Ngọc Anh',
      birthDate: DateTime(1990, 9, 3),
      relation: Relation.spouse,
      idNumber: '079190005678',
    ),
    HouseholdMember(
      id: 'm3',
      fullName: 'Nguyễn Minh Khang',
      birthDate: DateTime(2016, 6, 21),
      relation: Relation.child,
    ),
  ];

  static final declarationHistory = ValueNotifier<List<DeclarationSubmission>>([
    DeclarationSubmission(
      period: 'Kỳ I/2026',
      status: DeclarationStatus.approved,
      members: household,
      phone: '0903 412 678',
      submittedAt: DateTime(2026, 6, 8, 20, 15),
      reviewNote: 'Đã đối chiếu, khớp hồ sơ tạm trú.',
    ),
  ]);

  /// Bản kê khai của kỳ hiện tại; null = chưa gửi.
  static final currentDeclaration = ValueNotifier<DeclarationSubmission?>(null);

  static void submitDeclaration(List<HouseholdMember> members, String phone, String? note) {
    // TODO: POST /api/declarations
    currentDeclaration.value = DeclarationSubmission(
      period: 'Kỳ II/2026',
      status: DeclarationStatus.submitted,
      members: members,
      phone: phone,
      note: note,
      submittedAt: DateTime.now(),
    );
  }

  // ── Thông báo cá nhân ──
  static final notifications = ValueNotifier<List<UserNotification>>([
    UserNotification(
      id: 'n1',
      kind: NotificationKind.guest,
      title: 'Khách đã đến',
      body: 'Trần Thị Mai đã được bảo vệ xác nhận vào tòa nhà.',
      at: _ago(const Duration(minutes: 18)),
    ),
    UserNotification(
      id: 'n2',
      kind: NotificationKind.request,
      title: 'Phản ánh PA-0142 đang được xử lý',
      body: 'Kỹ thuật viên Trần Quốc Bảo hẹn xử lý vòi sen lúc 16:00 hôm nay.',
      at: _ago(const Duration(hours: 2)),
      ref: 'PA-0142',
    ),
    UserNotification(
      id: 'n3',
      kind: NotificationKind.invoice,
      title: 'Hóa đơn tháng 12/2026',
      body: 'Tổng 3.410.450 ₫, hạn thanh toán 15/12/2026.',
      at: _ago(const Duration(hours: 20)),
    ),
    UserNotification(
      id: 'n4',
      kind: NotificationKind.vehicle,
      title: 'Đăng ký xe bị từ chối',
      body: 'Xe VinFast Evo200 (59MĐ1-038.52): ảnh cà vẹt bị mờ. Vui lòng đăng ký lại.',
      at: _ago(const Duration(days: 3, hours: 2)),
      read: true,
    ),
    UserNotification(
      id: 'n5',
      kind: NotificationKind.declaration,
      title: 'Mở đợt kê khai kỳ II/2026',
      body: 'Hạn cuối 31/12/2026. Chủ hộ vui lòng cập nhật thành viên đang cư trú.',
      at: _ago(const Duration(days: 5)),
      read: true,
    ),
    UserNotification(
      id: 'n6',
      kind: NotificationKind.election,
      title: 'Bầu ban quản trị đã mở',
      body: 'Mỗi căn một phiếu, chọn tối đa 3 ứng viên.',
      at: _ago(const Duration(days: 1, hours: 1)),
      read: true,
    ),
  ]);

  static int get unreadCount => notifications.value.where((n) => !n.read).length;

  static void markRead(String id) =>
      notifications.value = [for (final n in notifications.value) n.id == id ? n.markRead() : n];

  static void markAllRead() => notifications.value = [for (final n in notifications.value) n.markRead()];
}
