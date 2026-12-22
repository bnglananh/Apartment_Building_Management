/**
 * Model phía web. Tên trạng thái và màu khớp với app Flutter (mobile/lib/core/models.dart).
 * Khi có backend: đổi thành interface khớp DTO trong backend/dto.
 */

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

export type Role = 'MANAGER' | 'ACCOUNTANT' | 'TECHNICIAN' | 'SECURITY' | 'BOARD' | 'RESIDENT';

export const ROLE_LABEL: Record<Role, string> = {
  MANAGER: 'Ban quản lý',
  ACCOUNTANT: 'Kế toán',
  TECHNICIAN: 'Kỹ thuật',
  SECURITY: 'Bảo vệ',
  BOARD: 'Ban quản trị',
  RESIDENT: 'Cư dân',
};

export interface StaffUser {
  username: string;
  fullName: string;
  role: Role;
  apartment?: string;
  householdHead?: boolean;
  phone?: string;
  email?: string;
}

// ───────── Tòa nhà, căn hộ, nhân khẩu ─────────

export interface Building {
  code: string; // 'A'
  name: string; // 'Block A'
  floors: number;
  perFloor: number;
  address?: string;
}

export type ApartmentStatus = 'occupied' | 'vacant' | 'renovating';

export const APARTMENT_STATUS: Record<ApartmentStatus, StatusMeta> = {
  occupied: { label: 'Đang ở', tone: 'success' },
  vacant: { label: 'Trống', tone: 'neutral' },
  renovating: { label: 'Đang sửa chữa', tone: 'warning' },
};

export interface Apartment {
  code: string; // 'A-05.03'
  building: string; // 'A'
  floor: number;
  area: number; // m²
  bedrooms: number;
  status: ApartmentStatus;
  owner?: string;
  phone?: string;
  residents: number;
  debt: number; // công nợ hiện tại
}

export type Relation = 'owner' | 'spouse' | 'child' | 'parent' | 'sibling' | 'other';

export const RELATION_LABEL: Record<Relation, string> = {
  owner: 'Chủ hộ',
  spouse: 'Vợ/Chồng',
  child: 'Con',
  parent: 'Bố/Mẹ',
  sibling: 'Anh/Chị/Em',
  other: 'Khác',
};

export interface Member {
  id: string;
  fullName: string;
  birthDate: Date;
  relation: Relation;
  idNumber?: string;
}

// ───────── Tài chính ─────────

export type InvoiceStatus = 'unpaid' | 'paid' | 'overdue' | 'cancelled';

export const INVOICE_STATUS: Record<InvoiceStatus, StatusMeta> = {
  unpaid: { label: 'Chưa thanh toán', tone: 'warning' },
  paid: { label: 'Đã thanh toán', tone: 'success' },
  overdue: { label: 'Quá hạn', tone: 'error' },
  cancelled: { label: 'Đã hủy', tone: 'neutral' },
};

export interface InvoiceItem {
  name: string;
  detail: string;
  amount: number;
}

export interface Invoice {
  code: string;
  apartment: string;
  owner: string;
  period: Date;
  dueDate: Date;
  status: InvoiceStatus;
  items: InvoiceItem[];
  total: number;
  paidAt?: Date;
  method?: string;
}

export interface MeterReading {
  apartment: string;
  owner: string;
  electricPrev: number;
  electricCur: number | null;
  waterPrev: number;
  waterCur: number | null;
}

// ───────── Vận hành ─────────

export type RequestStatus = 'newly' | 'assigned' | 'inProgress' | 'done' | 'cancelled';

export const REQUEST_STATUS: Record<RequestStatus, StatusMeta> = {
  newly: { label: 'Mới', tone: 'info' },
  assigned: { label: 'Đã giao kỹ thuật', tone: 'warning' },
  inProgress: { label: 'Đang xử lý', tone: 'info' },
  done: { label: 'Hoàn thành', tone: 'success' },
  cancelled: { label: 'Đã hủy', tone: 'neutral' },
};

export const REQUEST_CATEGORIES = ['Điện', 'Nước', 'Thang máy', 'Vệ sinh', 'An ninh', 'Khác'] as const;
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number];

export type Priority = 'low' | 'normal' | 'high';

export const PRIORITY: Record<Priority, StatusMeta> = {
  low: { label: 'Thấp', tone: 'neutral' },
  normal: { label: 'Bình thường', tone: 'info' },
  high: { label: 'Gấp', tone: 'error' },
};

export interface RequestEvent {
  status: RequestStatus;
  at: Date;
  note?: string;
}

export interface MaintenanceRequest {
  code: string;
  title: string;
  description: string;
  apartment: string;
  reporter: string;
  category: RequestCategory;
  priority: Priority;
  status: RequestStatus;
  createdAt: Date;
  assignee?: string;
  history: RequestEvent[];
  rating?: number;
}

export type VehicleType = 'motorbike' | 'car' | 'bicycle' | 'electricBike';

export const VEHICLE_TYPE: Record<VehicleType, string> = {
  motorbike: 'Xe máy',
  car: 'Ô tô',
  bicycle: 'Xe đạp',
  electricBike: 'Xe điện',
};

export type VehicleStatus = 'pending' | 'approved' | 'rejected';

export const VEHICLE_STATUS: Record<VehicleStatus, StatusMeta> = {
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  approved: { label: 'Đã duyệt', tone: 'success' },
  rejected: { label: 'Từ chối', tone: 'error' },
};

// ───────── Cộng đồng ─────────

export type ChatRoomType = 'building' | 'floor' | 'support';

export interface ChatRoom {
  id: string;
  type: ChatRoomType;
  name: string;
  description: string;
  members: number;
  unread: number;
  apartment?: string; // phòng hỗ trợ riêng của căn
}

export interface ChatMessage {
  id: string;
  roomId: string;
  sender: string;
  apartment?: string;
  content: string;
  at: Date;
  mine: boolean; // do ban quản lý (người đang đăng nhập) gửi
}

export type DeclarationStatus = 'submitted' | 'approved' | 'rejected';

export const DECLARATION_STATUS: Record<DeclarationStatus, StatusMeta> = {
  submitted: { label: 'Chờ duyệt', tone: 'warning' },
  approved: { label: 'Đã duyệt', tone: 'success' },
  rejected: { label: 'Cần bổ sung', tone: 'error' },
};

export interface DeclarationSubmission {
  id: string;
  apartment: string;
  owner: string;
  phone: string;
  submittedAt: Date;
  status: DeclarationStatus;
  note?: string;
  reviewNote?: string;
  before: Member[];
  after: Member[];
}

export type QuestionType = 'single' | 'multiple' | 'text';

export const QUESTION_TYPE: Record<QuestionType, string> = {
  single: 'Chọn một',
  multiple: 'Chọn nhiều',
  text: 'Tự luận',
};

export interface SurveyQuestionDraft {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  required: boolean;
}

export interface Candidate {
  id: string;
  name: string;
  apartment: string;
  bio: string;
}

// ───────── Bổ sung: Nhân khẩu, Tài khoản, Loại phí, Thông báo, Xe, Khách, Tiện ích, Khảo sát ─────────

export interface ResidentRecord {
  id: string;
  apartment: string;
  fullName: string;
  birthDate: Date;
  gender: 'Nam' | 'Nữ';
  idNumber?: string;
  phone?: string;
  email?: string;
  relation: Relation;
  householdHead: boolean;
  moveInDate: Date;
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  roles: Role[];
  apartment?: string;
  phone?: string;
  email?: string;
  enabled: boolean;
  createdAt: Date;
}

export type FeeCalcMethod = 'FIXED' | 'PER_M2' | 'ELECTRIC_TIERED' | 'METERED' | 'PER_VEHICLE';

export const FEE_CALC_LABEL: Record<FeeCalcMethod, string> = {
  FIXED: 'Cố định / căn',
  PER_M2: 'Theo diện tích (m²)',
  ELECTRIC_TIERED: 'Điện bậc thang',
  METERED: 'Theo chỉ số đồng hồ',
  PER_VEHICLE: 'Theo xe đã duyệt',
};

export interface FeeType {
  id: string;
  code: string;
  name: string;
  calcMethod: FeeCalcMethod;
  unitPrice: number;
  unit: string;
  tiers?: string;
  vehicleType?: VehicleType;
  active: boolean;
}

export type AnnouncementScope = 'ALL' | 'BUILDING' | 'FLOOR' | 'APARTMENT';

export const ANNOUNCEMENT_SCOPE_LABEL: Record<AnnouncementScope, string> = {
  ALL: 'Toàn chung cư',
  BUILDING: 'Theo tòa',
  FLOOR: 'Theo tầng',
  APARTMENT: 'Căn hộ cụ thể',
};

export interface Announcement {
  id: string;
  title: string;
  content: string;
  scope: AnnouncementScope;
  building?: string;
  floor?: number;
  apartment?: string;
  pinned: boolean;
  author: string;
  createdAt: Date;
}

export interface VehicleRecord {
  id: string;
  apartment: string;
  vehicleType: VehicleType;
  plateNumber: string;
  brand: string;
  color: string;
  ownerName: string;
  cardNumber?: string;
  status: VehicleStatus;
  rejectReason?: string;
  createdAt: Date;
}

export type GuestStatus = 'registered' | 'checkedIn' | 'checkedOut' | 'cancelled';

export const GUEST_STATUS: Record<GuestStatus, StatusMeta> = {
  registered: { label: 'Đã đăng ký', tone: 'info' },
  checkedIn: { label: 'Đang trong tòa', tone: 'success' },
  checkedOut: { label: 'Đã rời đi', tone: 'neutral' },
  cancelled: { label: 'Đã hủy', tone: 'error' },
};

export interface GuestRecord {
  id: string;
  apartment: string;
  registeredBy: string;
  fullName: string;
  idNumber?: string;
  phone?: string;
  plateNumber?: string;
  visitDate: Date;
  note?: string;
  status: GuestStatus;
  checkInAt?: Date;
  checkOutAt?: Date;
}

export interface Amenity {
  id: string;
  name: string;
  description: string;
  location: string;
  openTime: string; // '06:00'
  closeTime: string; // '22:00'
  maxHours: number;
  pricePerHour: number;
  active: boolean;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export const BOOKING_STATUS: Record<BookingStatus, StatusMeta> = {
  confirmed: { label: 'Đã xác nhận', tone: 'success' },
  cancelled: { label: 'Đã hủy', tone: 'neutral' },
};

export interface AmenityBooking {
  id: string;
  amenityId: string;
  amenityName: string;
  apartment: string;
  userName: string;
  date: string; // yyyy-MM-dd
  startTime: string; // '18:00'
  endTime: string; // '20:00'
  status: BookingStatus;
  note?: string;
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  startAt: Date;
  endAt: Date;
  anonymous: boolean;
  questions: SurveyQuestionDraft[];
  responsesCount: number;
  answeredByMe?: boolean;
}
