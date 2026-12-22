import 'theme/tokens.dart';

/// Model phía app. Khi có backend sẽ bổ sung fromJson khớp DTO.

enum InvoiceStatus {
  unpaid('Chưa thanh toán', StatusTone.warning),
  paid('Đã thanh toán', StatusTone.success),
  overdue('Quá hạn', StatusTone.error),
  cancelled('Đã hủy', StatusTone.neutral);

  const InvoiceStatus(this.label, this.tone);
  final String label;
  final StatusTone tone;
}

class InvoiceItem {
  const InvoiceItem({required this.name, required this.detail, required this.amount});
  final String name;
  final String detail;
  final int amount;
}

class Invoice {
  const Invoice({
    required this.code,
    required this.period,
    required this.dueDate,
    required this.status,
    required this.items,
    this.paidAt,
  });

  final String code;
  final DateTime period;
  final DateTime dueDate;
  final InvoiceStatus status;
  final List<InvoiceItem> items;
  final DateTime? paidAt;

  int get total => items.fold(0, (sum, i) => sum + i.amount);
}

class Announcement {
  const Announcement({
    required this.title,
    required this.summary,
    required this.publishedAt,
    this.important = false,
    this.body,
    this.author = 'Ban quản lý',
  });

  final String title;
  final String summary;
  final DateTime publishedAt;
  final bool important;

  /// Nội dung đầy đủ; null thì hiển thị phần tóm tắt.
  final String? body;
  final String author;
}

class ResidentProfile {
  const ResidentProfile({
    required this.fullName,
    required this.salutation,
    required this.apartmentCode,
    required this.building,
    required this.phone,
  });

  final String fullName;

  /// Cách xưng hô trong lời chào, ví dụ "anh Minh".
  final String salutation;
  final String apartmentCode;
  final String building;
  final String phone;
}

// ───────────────────────── Phản ánh & sửa chữa ─────────────────────────

enum RequestStatus {
  newly('Mới', StatusTone.info),
  assigned('Đã giao kỹ thuật', StatusTone.warning),
  inProgress('Đang xử lý', StatusTone.info),
  done('Hoàn thành', StatusTone.success),
  cancelled('Đã hủy', StatusTone.neutral);

  const RequestStatus(this.label, this.tone);
  final String label;
  final StatusTone tone;
}

enum RequestCategory {
  electric('Điện'),
  water('Nước'),
  elevator('Thang máy'),
  hygiene('Vệ sinh'),
  security('An ninh'),
  other('Khác');

  const RequestCategory(this.label);
  final String label;
}

/// Một mốc trong tiến độ xử lý.
class RequestEvent {
  const RequestEvent(this.status, this.at, [this.note]);
  final RequestStatus status;
  final DateTime at;
  final String? note;
}

class MaintenanceRequest {
  const MaintenanceRequest({
    required this.code,
    required this.title,
    required this.description,
    required this.category,
    required this.history,
    this.assignee,
    this.imagePaths = const [],
    this.rating,
  });

  final String code;
  final String title;
  final String description;
  final RequestCategory category;

  /// Theo thứ tự thời gian, phần tử cuối là trạng thái hiện tại.
  final List<RequestEvent> history;
  final String? assignee;
  final List<String> imagePaths;
  final int? rating;

  RequestStatus get status => history.last.status;
  DateTime get createdAt => history.first.at;

  MaintenanceRequest copyWith({List<RequestEvent>? history, int? rating}) => MaintenanceRequest(
    code: code,
    title: title,
    description: description,
    category: category,
    history: history ?? this.history,
    assignee: assignee,
    imagePaths: imagePaths,
    rating: rating ?? this.rating,
  );
}

// ───────────────────────── Tiện ích ─────────────────────────

class Amenity {
  const Amenity({
    required this.id,
    required this.name,
    required this.location,
    required this.openHour,
    required this.closeHour,
    required this.maxHours,
    required this.pricePerHour,
  });

  final String id;
  final String name;
  final String location;
  final int openHour;
  final int closeHour;
  final int maxHours;

  /// 0 = miễn phí.
  final int pricePerHour;
}

class AmenityBooking {
  const AmenityBooking({
    required this.amenity,
    required this.date,
    required this.startHour,
    required this.endHour,
  });

  final Amenity amenity;
  final DateTime date;
  final int startHour;
  final int endHour;

  int get hours => endHour - startHour;
  int get price => hours * amenity.pricePerHour;
}

// ───────────────────────── Chat ─────────────────────────

enum ChatRoomType { building, floor, support }

class ChatRoom {
  const ChatRoom({
    required this.id,
    required this.type,
    required this.name,
    required this.description,
    this.unread = 0,
  });

  final String id;
  final ChatRoomType type;
  final String name;
  final String description;
  final int unread;

  /// Kênh tòa: chỉ ban quản trị được gửi.
  bool get readOnly => type == ChatRoomType.building;
}

class ChatMessage {
  const ChatMessage({
    required this.sender,
    required this.content,
    required this.at,
    this.mine = false,
    this.fromBoard = false,
  });

  final String sender;
  final String content;
  final DateTime at;
  final bool mine;

  /// Tin từ ban quản trị / ban quản lý → hiện nhãn "BQT".
  final bool fromBoard;
}

// ───────────────────────── Bầu cử ─────────────────────────

enum ElectionStatus { draft, open, closed }

class Candidate {
  const Candidate({required this.id, required this.name, required this.apartment, required this.bio});

  final String id;
  final String name;
  final String apartment;
  final String bio;

  String get initials {
    final parts = name.split(' ');
    return parts.length < 2 ? parts.first[0] : '${parts[parts.length - 2][0]}${parts.last[0]}';
  }
}

class Election {
  const Election({
    required this.title,
    required this.description,
    required this.startAt,
    required this.endAt,
    required this.seats,
    required this.candidates,
  });

  final String title;
  final String description;
  final DateTime startAt;
  final DateTime endAt;
  final int seats;
  final List<Candidate> candidates;

  ElectionStatus statusAt(DateTime now) {
    if (now.isBefore(startAt)) return ElectionStatus.draft;
    if (now.isBefore(endAt)) return ElectionStatus.open;
    return ElectionStatus.closed;
  }
}

// ───────────────────────── Xe ─────────────────────────

enum VehicleType {
  motorbike('Xe máy'),
  car('Ô tô'),
  bicycle('Xe đạp'),
  electricBike('Xe điện');

  const VehicleType(this.label);
  final String label;

  /// Xe đạp không có biển số.
  bool get needsPlate => this != VehicleType.bicycle;
}

enum VehicleStatus {
  pending('Chờ duyệt', StatusTone.warning),
  approved('Đã duyệt', StatusTone.success),
  rejected('Từ chối', StatusTone.error);

  const VehicleStatus(this.label, this.tone);
  final String label;
  final StatusTone tone;
}

class Vehicle {
  const Vehicle({
    required this.id,
    required this.type,
    required this.brand,
    required this.color,
    required this.status,
    required this.registeredAt,
    this.plate,
    this.cardNumber,
    this.rejectReason,
  });

  final String id;
  final VehicleType type;
  final String? plate;
  final String brand;
  final String color;
  final VehicleStatus status;
  final DateTime registeredAt;

  /// Số thẻ gửi xe, có khi đã duyệt.
  final String? cardNumber;
  final String? rejectReason;
}

// ───────────────────────── Khách ─────────────────────────

enum GuestStatus {
  registered('Đã đăng ký', StatusTone.info),
  checkedIn('Đang ở tòa nhà', StatusTone.success),
  checkedOut('Đã ra về', StatusTone.neutral),
  cancelled('Đã hủy', StatusTone.neutral);

  const GuestStatus(this.label, this.tone);
  final String label;
  final StatusTone tone;
}

class Guest {
  const Guest({
    required this.id,
    required this.name,
    required this.phone,
    required this.visitDate,
    required this.status,
    this.idNumber,
    this.plate,
    this.note,
    this.checkInAt,
    this.checkOutAt,
  });

  final String id;
  final String name;
  final String phone;
  final DateTime visitDate;
  final GuestStatus status;
  final String? idNumber;
  final String? plate;
  final String? note;
  final DateTime? checkInAt;
  final DateTime? checkOutAt;

  /// Còn hiệu lực: chưa ra về / chưa hủy và ngày đến chưa qua.
  bool isUpcoming(DateTime now) {
    final today = DateTime(now.year, now.month, now.day);
    return switch (status) {
      GuestStatus.checkedIn => true,
      GuestStatus.registered => !visitDate.isBefore(today),
      _ => false,
    };
  }

  Guest withStatus(GuestStatus s) => Guest(
    id: id,
    name: name,
    phone: phone,
    visitDate: visitDate,
    status: s,
    idNumber: idNumber,
    plate: plate,
    note: note,
    checkInAt: checkInAt,
    checkOutAt: checkOutAt,
  );
}

// ───────────────────────── Khảo sát ─────────────────────────

enum QuestionType { single, multiple, text }

class SurveyQuestion {
  const SurveyQuestion({
    required this.id,
    required this.text,
    required this.type,
    this.options = const [],
    this.required = true,
  });

  final String id;
  final String text;
  final QuestionType type;
  final List<String> options;
  final bool required;
}

class Survey {
  const Survey({
    required this.id,
    required this.title,
    required this.description,
    required this.deadline,
    required this.questions,
    required this.responses,
    this.anonymous = false,
  });

  final String id;
  final String title;
  final String description;
  final DateTime deadline;
  final List<SurveyQuestion> questions;

  /// Số căn đã trả lời.
  final int responses;
  final bool anonymous;

  bool isOpenAt(DateTime now) => now.isBefore(deadline);
}

// ───────────────────────── Kê khai nhân khẩu ─────────────────────────

enum Relation {
  owner('Chủ hộ'),
  spouse('Vợ/Chồng'),
  child('Con'),
  parent('Bố/Mẹ'),
  sibling('Anh/Chị/Em'),
  other('Khác');

  const Relation(this.label);
  final String label;
}

/// Trạng thái thay đổi so với hồ sơ đang lưu, hiện thành tag trên thẻ thành viên.
enum MemberChange { none, added, edited }

class HouseholdMember {
  const HouseholdMember({
    required this.id,
    required this.fullName,
    required this.birthDate,
    required this.relation,
    this.idNumber,
    this.change = MemberChange.none,
  });

  final String id;
  final String fullName;
  final DateTime birthDate;
  final Relation relation;

  /// CCCD; bắt buộc từ 14 tuổi.
  final String? idNumber;
  final MemberChange change;

  int ageAt(DateTime now) {
    var age = now.year - birthDate.year;
    if (now.month < birthDate.month || (now.month == birthDate.month && now.day < birthDate.day)) age--;
    return age;
  }
}

class DeclarationCampaign {
  const DeclarationCampaign({
    required this.title,
    required this.description,
    required this.openFrom,
    required this.openTo,
  });

  final String title;
  final String description;
  final DateTime openFrom;
  final DateTime openTo;

  bool isOpenAt(DateTime now) => !now.isBefore(openFrom) && now.isBefore(openTo);
}

enum DeclarationStatus {
  draft('Chưa kê khai', StatusTone.neutral),
  submitted('Chờ duyệt', StatusTone.warning),
  approved('Đã duyệt', StatusTone.success),
  rejected('Cần bổ sung', StatusTone.error);

  const DeclarationStatus(this.label, this.tone);
  final String label;
  final StatusTone tone;
}

class DeclarationSubmission {
  const DeclarationSubmission({
    required this.period,
    required this.status,
    required this.members,
    required this.phone,
    required this.submittedAt,
    this.note,
    this.reviewNote,
  });

  final String period;
  final DeclarationStatus status;
  final List<HouseholdMember> members;
  final String phone;
  final String? note;
  final DateTime submittedAt;

  /// Lý do từ chối hoặc ghi chú của ban quản lý.
  final String? reviewNote;
}

// ───────────────────────── Thông báo cá nhân ─────────────────────────

enum NotificationKind { invoice, request, guest, vehicle, booking, survey, election, declaration }

class UserNotification {
  const UserNotification({
    required this.id,
    required this.kind,
    required this.title,
    required this.body,
    required this.at,
    this.read = false,
    this.ref,
  });

  final String id;
  final NotificationKind kind;
  final String title;
  final String body;
  final DateTime at;
  final bool read;

  /// Mã đối tượng liên quan (mã phản ánh, mã khảo sát...) để mở đúng màn.
  final String? ref;

  UserNotification markRead() =>
      UserNotification(id: id, kind: kind, title: title, body: body, at: at, read: true, ref: ref);
}
