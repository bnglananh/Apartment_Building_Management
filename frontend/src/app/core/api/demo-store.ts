import { Injectable, computed, signal } from '@angular/core';

import {
  Amenity,
  AmenityBooking,
  Announcement,
  Apartment,
  ApartmentStatus,
  Building,
  Candidate,
  ChatMessage,
  ChatRoom,
  DeclarationSubmission,
  FeeType,
  GuestRecord,
  Invoice,
  InvoiceStatus,
  MaintenanceRequest,
  Member,
  MeterReading,
  Priority,
  RequestCategory,
  RequestEvent,
  RequestStatus,
  ResidentRecord,
  Survey,
  UserAccount,
  VehicleRecord,
  VehicleStatus,
  VehicleType,
} from './models';

/**
 * Dữ liệu mẫu trong bộ nhớ để dựng giao diện khi chưa có backend.
 * Mỗi nhóm dữ liệu là một signal; thay bằng ApiService + STOMP khi nối API.
 * Dữ liệu sinh theo hạt giống cố định nên mỗi lần tải trang đều như nhau.
 */

// Bộ sinh số giả ngẫu nhiên có hạt giống (mulberry32)
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = rng(20261203);
const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];

const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Dương', 'Lý', 'Trương'];
const DEM_NAM = ['Văn', 'Minh', 'Quốc', 'Đức', 'Hoàng', 'Thanh', 'Gia', 'Hữu', 'Công', 'Tuấn'];
const DEM_NU = ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Bảo', 'Mỹ', 'Phương', 'Kim', 'Hồng', 'Diệu'];
const TEN_NAM = ['An', 'Bảo', 'Cường', 'Dũng', 'Hải', 'Hùng', 'Khang', 'Long', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Tâm', 'Thịnh', 'Trung', 'Việt'];
const TEN_NU = ['Anh', 'Chi', 'Dung', 'Giang', 'Hà', 'Hằng', 'Lan', 'Linh', 'Mai', 'Ngân', 'Nhung', 'Oanh', 'Quyên', 'Thảo', 'Trang', 'Yến'];

function personName(female = rand() < 0.45) {
  return female
    ? `${pick(HO)} ${pick(DEM_NU)} ${pick(TEN_NU)}`
    : `${pick(HO)} ${pick(DEM_NAM)} ${pick(TEN_NAM)}`;
}

function phone() {
  const prefix = pick(['090', '091', '093', '097', '098', '038', '035', '070', '077', '083']);
  const n = () => Math.floor(rand() * 10);
  return `${prefix}${n()} ${n()}${n()}${n()} ${n()}${n()}${n()}`;
}

const pad2 = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60000);
const DAY = 1440;

/** Kỳ hiện tại = tháng của hôm nay. */
const currentPeriod = new Date(now.getFullYear(), now.getMonth(), 1);
const periodAt = (offset: number) => new Date(now.getFullYear(), now.getMonth() + offset, 1);

// ───────────── Tòa, căn hộ ─────────────

const BUILDINGS: Building[] = [
  { code: 'A', name: 'Block A', floors: 20, perFloor: 8, address: '341 Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM' },
  { code: 'B', name: 'Block B', floors: 20, perFloor: 8, address: '343 Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM' },
];

const AREAS = [56.5, 68.2, 78.5, 92.4, 105.8];

function buildApartments(): Apartment[] {
  const list: Apartment[] = [];
  for (const b of BUILDINGS) {
    for (let f = 1; f <= b.floors; f++) {
      for (let u = 1; u <= b.perFloor; u++) {
        const code = `${b.code}-${pad2(f)}.${pad2(u)}`;
        const r = rand();
        const status: ApartmentStatus = r < 0.88 ? 'occupied' : r < 0.96 ? 'vacant' : 'renovating';
        const area = AREAS[(u - 1) % AREAS.length];
        const occupied = status !== 'vacant';
        const debtRoll = rand();
        list.push({
          code,
          building: b.code,
          floor: f,
          area,
          bedrooms: area < 60 ? 1 : area < 80 ? 2 : 3,
          status,
          owner: occupied ? personName() : undefined,
          phone: occupied ? phone() : undefined,
          residents: status === 'occupied' ? 1 + Math.floor(rand() * 5) : 0,
          debt: status === 'occupied' && debtRoll < 0.12 ? Math.round((2 + rand() * 9) * 1_000) * 1000 : 0,
        });
      }
    }
  }
  // Căn của cư dân demo trên app
  const minh = list.find((a) => a.code === 'A-05.03')!;
  Object.assign(minh, {
    status: 'occupied',
    owner: 'Nguyễn Văn Minh',
    phone: '0903 412 678',
    residents: 3,
    area: 78.5,
    bedrooms: 2,
    debt: 3_410_450,
  });
  return list;
}

// ───────────── Hóa đơn ─────────────

const PARKING = { car: 1_200_000, moto: 120_000 };

function invoiceFor(a: Apartment, period: Date, status: InvoiceStatus, seed: number): Invoice {
  const r = rng(seed);
  const kwh = 120 + Math.floor(r() * 260);
  const m3 = 6 + Math.floor(r() * 14);
  const cars = r() < 0.35 ? 1 : 0;
  const motos = 1 + Math.floor(r() * 2);
  const elec = Math.round(kwh * (2_650 + r() * 300));
  const items = [
    { name: 'Phí quản lý', detail: `${a.area.toLocaleString('vi-VN')} m² × 12.000 ₫`, amount: Math.round(a.area * 12_000) },
    { name: 'Tiền điện', detail: `${kwh} kWh · bậc thang`, amount: elec },
    { name: 'Tiền nước', detail: `${m3} m³ × 18.000 ₫`, amount: m3 * 18_000 },
    {
      name: 'Gửi xe',
      detail: [cars ? `${cars} ô tô` : '', `${motos} xe máy`].filter(Boolean).join(' · '),
      amount: cars * PARKING.car + motos * PARKING.moto,
    },
  ];
  const due = new Date(period.getFullYear(), period.getMonth(), 15);
  return {
    code: `HD-${String(period.getFullYear()).slice(2)}${pad2(period.getMonth() + 1)}-${a.code.replace(/[-.]/g, '')}`,
    apartment: a.code,
    owner: a.owner ?? '—',
    period,
    dueDate: due,
    status,
    items,
    total: items.reduce((s, i) => s + i.amount, 0),
    paidAt: status === 'paid' ? new Date(due.getTime() - Math.floor(r() * 12) * 86400000 - r() * 36e6) : undefined,
    method: status === 'paid' ? (r() < 0.7 ? 'VNPay' : 'Chuyển khoản') : undefined,
  };
}

function buildInvoices(apartments: Apartment[]): Invoice[] {
  const occupied = apartments.filter((a) => a.status !== 'vacant');
  const list: Invoice[] = [];
  occupied.forEach((a, i) => {
    // Kỳ hiện tại: phần lớn chưa thanh toán (hạn 15)
    const cur = a.code === 'A-05.03' ? 'unpaid' : rand() < 0.38 ? 'paid' : 'unpaid';
    list.push(invoiceFor(a, currentPeriod, cur, i * 31 + 7));
    // Kỳ trước: phần lớn đã thanh toán, căn có công nợ thì quá hạn
    list.push(invoiceFor(a, periodAt(-1), a.debt > 0 && a.code !== 'A-05.03' ? 'overdue' : 'paid', i * 31 + 11));
  });
  const minh = list.find((x) => x.apartment === 'A-05.03' && x.period === currentPeriod)!;
  minh.items = [
    { name: 'Phí quản lý', detail: '78,5 m² × 12.000 ₫', amount: 942_000 },
    { name: 'Tiền điện', detail: '312 kWh · bậc thang', amount: 896_450 },
    { name: 'Tiền nước', detail: '14 m³ × 18.000 ₫', amount: 252_000 },
    { name: 'Gửi xe', detail: '1 ô tô · 1 xe máy', amount: 1_320_000 },
  ];
  minh.total = 3_410_450;
  return list;
}

/** Doanh thu 12 kỳ gần nhất: phát hành và đã thu (tỷ lệ thu kỳ hiện tại còn thấp vì chưa tới hạn). */
function buildRevenue() {
  const r = rng(77);
  return Array.from({ length: 12 }, (_, i) => {
    const period = periodAt(i - 11);
    const billed = Math.round((880 + i * 6 + r() * 70) * 1e6);
    const rate = i === 11 ? 0.41 : i === 10 ? 0.93 : 0.95 + r() * 0.04;
    return { period, billed, collected: Math.round(billed * rate) };
  });
}

// ───────────── Chỉ số điện nước ─────────────

function buildReadings(apartments: Apartment[]): MeterReading[] {
  return apartments
    .filter((a) => a.building === 'A' && a.floor <= 6 && a.status !== 'vacant')
    .map((a, i) => {
      const r = rng(i + 400);
      const ePrev = 8_000 + Math.floor(r() * 9_000);
      const wPrev = 300 + Math.floor(r() * 600);
      // Tầng 1–2 đã nhập xong, còn lại chờ nhập
      const done = a.floor <= 2;
      return {
        apartment: a.code,
        owner: a.owner ?? '—',
        electricPrev: ePrev,
        electricCur: done ? ePrev + 120 + Math.floor(r() * 250) : null,
        waterPrev: wPrev,
        waterCur: done ? wPrev + 6 + Math.floor(r() * 12) : null,
      };
    });
}

// ───────────── Phản ánh ─────────────

const TECHS = ['Trần Quốc Bảo', 'Lê Văn Hùng', 'Phạm Đức Long'];

function buildRequests(): MaintenanceRequest[] {
  const seeds: [string, string, RequestCategory, Priority, RequestStatus, string, number][] = [
    ['Vòi sen phòng tắm rò nước', 'Vòi sen phòng tắm chính rò nước ở khớp nối, nước chảy liên tục kể cả khi đã khóa.', 'Nước', 'normal', 'inProgress', 'A-05.03', 27 * 60],
    ['Thang máy số 3 kêu lạ khi dừng tầng', 'Thang máy số 3 Block B phát tiếng rít khi dừng ở các tầng 10–14, cư dân lo ngại an toàn.', 'Thang máy', 'high', 'newly', 'B-12.06', 35],
    ['Mất điện ổ cắm phòng khách', 'Toàn bộ ổ cắm phòng khách mất điện, cầu dao tổng vẫn bình thường.', 'Điện', 'high', 'newly', 'A-14.02', 80],
    ['Rác tồn ở phòng rác tầng 9', 'Phòng rác tầng 9 Block A chưa được dọn từ sáng, có mùi.', 'Vệ sinh', 'normal', 'newly', 'A-09.05', 150],
    ['Cửa thoát hiểm tầng 7 không đóng được', 'Cửa thoát hiểm cầu thang bộ tầng 7 bị kẹt bản lề.', 'An ninh', 'normal', 'assigned', 'B-07.01', 5 * 60],
    ['Đèn hành lang tầng 11 chập chờn', 'Đèn gần thang máy tầng 11 Block B nhấp nháy liên tục buổi tối.', 'Điện', 'low', 'assigned', 'B-11.08', 9 * 60],
    ['Nước yếu vào giờ cao điểm', 'Từ 18:00–20:00 áp lực nước rất yếu, không dùng được máy nước nóng.', 'Nước', 'normal', 'inProgress', 'A-18.04', 2 * DAY],
    ['Camera hầm B2 khu C không hoạt động', 'Camera số 14 hầm B2 khu ô tô không lên hình trên màn hình bảo vệ.', 'An ninh', 'high', 'inProgress', 'B-03.02', DAY + 120],
    ['Thấm trần nhà vệ sinh', 'Trần nhà vệ sinh phụ có vệt ố, nghi thấm từ căn tầng trên.', 'Nước', 'normal', 'assigned', 'A-08.07', 3 * DAY],
    ['Đèn hành lang tầng 5 không sáng', 'Hai bóng đèn hành lang gần thang máy số 2 tầng 5 không sáng từ tối qua.', 'Điện', 'low', 'done', 'A-05.01', 6 * DAY],
    ['Kẹt thẻ từ cổng hầm', 'Thẻ xe XM-0921 không quẹt được ở cổng vào hầm B1.', 'An ninh', 'normal', 'done', 'B-16.03', 4 * DAY],
    ['Vệ sinh kính sảnh Block B', 'Kính sảnh chính Block B bám bụi nhiều sau đợt mưa.', 'Vệ sinh', 'low', 'done', 'B-01.04', 8 * DAY],
    ['Bồn cầu chảy nước liên tục', 'Phao bồn cầu hỏng, nước chảy liên tục vào bồn.', 'Nước', 'normal', 'done', 'A-12.03', 10 * DAY],
    ['Thang máy số 1 dừng lệch tầng', 'Thang máy số 1 Block A dừng lệch khoảng 3cm so với sàn tầng 6.', 'Thang máy', 'high', 'done', 'A-06.06', 12 * DAY],
    ['Ổ khóa hộp thư bị hỏng', 'Không mở được hộp thư căn hộ ở sảnh.', 'Khác', 'low', 'cancelled', 'B-09.02', 9 * DAY],
  ];
  return seeds.map(([title, description, category, priority, status, apartment, minutesAgo], i) => {
    const createdAt = ago(minutesAgo);
    const assignee = status === 'newly' || status === 'cancelled' ? undefined : TECHS[i % TECHS.length];
    const history: RequestEvent[] = [{ status: 'newly', at: createdAt }];
    const step = (k: number) => new Date(createdAt.getTime() + k * Math.max(minutesAgo * 15000, 600000));
    if (status === 'cancelled') history.push({ status: 'cancelled', at: step(1) });
    if (['assigned', 'inProgress', 'done'].includes(status)) {
      history.push({ status: 'assigned', at: step(1), note: `Giao cho kỹ thuật viên ${assignee}` });
    }
    if (['inProgress', 'done'].includes(status)) history.push({ status: 'inProgress', at: step(2) });
    if (status === 'done') history.push({ status: 'done', at: step(3) });
    return {
      code: `PA-0${142 - i}`,
      title,
      description,
      apartment,
      reporter: apartment === 'A-05.03' ? 'Nguyễn Văn Minh' : personName(),
      category,
      priority,
      status,
      createdAt,
      assignee,
      history,
      rating: status === 'done' ? 4 + (i % 2) : undefined,
    };
  });
}

// ───────────── Xe, khách ─────────────

function buildVehicles(apartments: Apartment[]) {
  const occ = apartments.filter((a) => a.status === 'occupied');
  const brands: Record<VehicleType, string[]> = {
    car: ['Mazda CX-5', 'Toyota Vios', 'Hyundai Accent', 'VinFast VF 8', 'Kia Seltos', 'Honda City'],
    motorbike: ['Honda Vision', 'Honda SH', 'Yamaha Grande', 'Honda Air Blade', 'Piaggio Liberty'],
    electricBike: ['VinFast Evo200', 'VinFast Klara', 'Yadea Odora'],
    bicycle: ['Giant Escape', 'Trek FX'],
  };
  const colors = ['Trắng', 'Đen', 'Bạc', 'Đỏ đô', 'Xanh rêu', 'Xám'];
  return Array.from({ length: 36 }, (_, i) => {
    const type = pick<VehicleType>(['motorbike', 'motorbike', 'car', 'electricBike', 'bicycle']);
    const status: VehicleStatus = i < 6 ? 'pending' : i < 8 ? 'rejected' : 'approved';
    const a = occ[(i * 7) % occ.length];
    const d = () => Math.floor(rand() * 10);
    const plate =
      type === 'bicycle'
        ? undefined
        : type === 'car'
          ? `51${pick(['K', 'H', 'G'])}-${d()}${d()}${d()}.${d()}${d()}`
          : `59${pick(['X3', 'T1', 'H2', 'MĐ1'])}-${d()}${d()}${d()}.${d()}${d()}`;
    return {
      id: `v${i}`,
      apartment: a.code,
      owner: a.owner!,
      type,
      plate,
      brand: pick(brands[type]),
      color: pick(colors),
      status,
      registeredAt: ago((i + 1) * 300 + Math.floor(rand() * 2000)),
      cardNumber: status === 'approved' ? `${type === 'car' ? 'OT' : 'XM'}-${String(400 + i * 23).padStart(4, '0')}` : undefined,
    };
  });
}

function buildGuests(apartments: Apartment[]) {
  const occ = apartments.filter((a) => a.status === 'occupied');
  const statuses = ['checkedIn', 'checkedIn', 'registered', 'registered', 'registered', 'checkedOut', 'checkedOut', 'cancelled'] as const;
  return Array.from({ length: 16 }, (_, i) => {
    const status = statuses[i % statuses.length];
    const a = occ[(i * 13 + 5) % occ.length];
    const dayOffset = status === 'registered' ? i % 3 : status === 'checkedIn' ? 0 : -(1 + (i % 4));
    const visit = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    return {
      id: `g${i}`,
      name: personName(),
      phone: phone(),
      apartment: a.code,
      host: a.owner!,
      visitDate: visit,
      plate: rand() < 0.4 ? `51${pick(['H', 'K'])}-${Math.floor(rand() * 900 + 100)}.${Math.floor(rand() * 90 + 10)}` : undefined,
      status,
      checkInAt: status === 'checkedIn' || status === 'checkedOut' ? new Date(visit.getTime() + (9 + (i % 9)) * 36e5) : undefined,
    };
  });
}

// ───────────── Chat ─────────────

function buildChat(): { rooms: ChatRoom[]; messages: ChatMessage[] } {
  const rooms: ChatRoom[] = [
    { id: 'support-A-05.03', type: 'support', name: 'Nguyễn Văn Minh', apartment: 'A-05.03', description: 'Hỗ trợ căn A-05.03', members: 2, unread: 1 },
    { id: 'support-B-12.06', type: 'support', name: 'Trương Thị Hồng', apartment: 'B-12.06', description: 'Hỗ trợ căn B-12.06', members: 2, unread: 2 },
    { id: 'support-A-14.02', type: 'support', name: 'Phạm Hữu Sơn', apartment: 'A-14.02', description: 'Hỗ trợ căn A-14.02', members: 2, unread: 0 },
    { id: 'support-B-07.01', type: 'support', name: 'Đỗ Kim Ngân', apartment: 'B-07.01', description: 'Hỗ trợ căn B-07.01', members: 2, unread: 0 },
    { id: 'building-A', type: 'building', name: 'Kênh Block A', description: 'Thông báo chính thức · chỉ BQT gửi', members: 162, unread: 0 },
    { id: 'building-B', type: 'building', name: 'Kênh Block B', description: 'Thông báo chính thức · chỉ BQT gửi', members: 158, unread: 0 },
    { id: 'floor-A5', type: 'floor', name: 'Tầng 5 · Block A', description: 'Cư dân cùng tầng', members: 19, unread: 3 },
  ];
  let id = 0;
  const m = (roomId: string, sender: string, content: string, minutesAgo: number, mine = false, apartment?: string): ChatMessage => ({
    id: `m${id++}`,
    roomId,
    sender,
    content,
    at: ago(minutesAgo),
    mine,
    apartment,
  });
  const messages = [
    m('support-A-05.03', 'Ban quản lý', 'Chào anh Minh, phản ánh PA-0142 đã được giao cho kỹ thuật viên. Anh cần hỗ trợ thêm gì cứ nhắn tại đây ạ.', DAY, true),
    m('support-A-05.03', 'Nguyễn Văn Minh', 'Cảm ơn BQL. Chiều nay khoảng mấy giờ kỹ thuật lên được ạ? Nhà mình 17:00 mới có người.', 95, false, 'A-05.03'),
    m('support-A-05.03', 'Nguyễn Văn Minh', 'Nếu được thì sau 17:00 giúp mình nhé.', 94, false, 'A-05.03'),
    m('support-B-12.06', 'Trương Thị Hồng', 'Thang máy số 3 lại kêu to lắm ạ, sáng nay con tôi đi học sợ không dám vào.', 40, false, 'B-12.06'),
    m('support-B-12.06', 'Trương Thị Hồng', 'Mong BQL kiểm tra sớm giúp.', 38, false, 'B-12.06'),
    m('support-A-14.02', 'Phạm Hữu Sơn', 'Ổ cắm phòng khách nhà tôi mất điện hết rồi.', 85, false, 'A-14.02'),
    m('support-A-14.02', 'Ban quản lý', 'Dạ BQL đã ghi nhận, kỹ thuật viên Phạm Đức Long sẽ lên trong 30 phút ạ.', 70, true),
    m('support-B-07.01', 'Đỗ Kim Ngân', 'Tôi đã nhận thẻ xe, cảm ơn BQL.', 2 * DAY, false, 'B-07.01'),
    m('building-A', 'Ban quản trị', 'Kính gửi cư dân Block A: hệ thống PCCC sẽ được kiểm tra định kỳ vào sáng thứ Năm. Chuông báo có thể kêu ngắt quãng trong 15 phút.', 2 * DAY + 240, true),
    m('building-A', 'Ban quản trị', 'Thang máy số 2 tạm ngưng từ 8:00 đến 11:30 ngày 05/12 để bảo trì. Mong cư dân thông cảm.', 360, true),
    m('floor-A5', 'Phạm Thu Hà', 'Nhà mình có nhận giúp một bưu kiện của căn 05.03 nhé.', 180, false, 'A-05.07'),
    m('floor-A5', 'Đỗ Minh Khoa', 'Cuối tuần tầng mình có ai đi họp cư dân không?', 25, false, 'A-05.01'),
  ];
  return { rooms, messages };
}

// ───────────── Kê khai ─────────────

const mem = (id: string, fullName: string, birth: string, relation: Member['relation'], idNumber?: string): Member => {
  const [d, mo, y] = birth.split('/').map(Number);
  return { id, fullName, birthDate: new Date(y, mo - 1, d), relation, idNumber };
};

function buildDeclarations(): DeclarationSubmission[] {
  return [
    {
      id: 'dk1',
      apartment: 'A-05.03',
      owner: 'Nguyễn Văn Minh',
      phone: '0903 412 678',
      submittedAt: ago(50),
      status: 'submitted',
      note: 'Bé Khang đi học xa từ tháng 9, cuối tuần vẫn về ở cùng gia đình.',
      before: [
        mem('m1', 'Nguyễn Văn Minh', '12/04/1988', 'owner', '079088001234'),
        mem('m2', 'Phạm Ngọc Anh', '03/09/1990', 'spouse', '079190005678'),
        mem('m3', 'Nguyễn Minh Khang', '21/06/2016', 'child'),
      ],
      after: [
        mem('m1', 'Nguyễn Văn Minh', '12/04/1988', 'owner', '079088001234'),
        mem('m2', 'Phạm Ngọc Anh', '03/09/1990', 'spouse', '079190005678'),
        mem('m3', 'Nguyễn Minh Khang', '21/06/2016', 'other'),
        mem('m4', 'Phạm Thị Lựu', '15/02/1962', 'parent', '079162003311'),
      ],
    },
    {
      id: 'dk2',
      apartment: 'B-12.06',
      owner: 'Trương Thị Hồng',
      phone: '0938 551 204',
      submittedAt: ago(3 * 60),
      status: 'submitted',
      before: [
        mem('b1', 'Trương Thị Hồng', '02/11/1985', 'owner', '079185004521'),
        mem('b2', 'Lê Quốc Trung', '19/07/1983', 'spouse', '079083002210'),
        mem('b3', 'Lê Trương Bảo Ngọc', '08/03/2012', 'child'),
      ],
      after: [
        mem('b1', 'Trương Thị Hồng', '02/11/1985', 'owner', '079185004521'),
        mem('b3', 'Lê Trương Bảo Ngọc', '08/03/2012', 'child', '079312000876'),
      ],
    },
    {
      id: 'dk3',
      apartment: 'A-18.04',
      owner: 'Võ Thanh Long',
      phone: '0977 302 118',
      submittedAt: ago(DAY + 200),
      status: 'submitted',
      note: 'Thêm em trai lên ở cùng để đi làm.',
      before: [mem('c1', 'Võ Thanh Long', '25/12/1991', 'owner', '079091007788')],
      after: [
        mem('c1', 'Võ Thanh Long', '25/12/1991', 'owner', '079091007788'),
        mem('c2', 'Võ Thanh Hải', '10/05/1999', 'sibling', '079099001845'),
      ],
    },
    {
      id: 'dk4',
      apartment: 'B-03.02',
      owner: 'Huỳnh Mỹ Linh',
      phone: '0909 118 447',
      submittedAt: ago(2 * DAY),
      status: 'approved',
      reviewNote: 'Khớp hồ sơ tạm trú.',
      before: [
        mem('d1', 'Huỳnh Mỹ Linh', '30/01/1979', 'owner', '079179000123'),
        mem('d2', 'Bùi Đức Thịnh', '14/09/1977', 'spouse', '079077004412'),
      ],
      after: [
        mem('d1', 'Huỳnh Mỹ Linh', '30/01/1979', 'owner', '079179000123'),
        mem('d2', 'Bùi Đức Thịnh', '14/09/1977', 'spouse', '079077004412'),
      ],
    },
    {
      id: 'dk5',
      apartment: 'A-09.05',
      owner: 'Đặng Công Dũng',
      phone: '0983 664 920',
      submittedAt: ago(3 * DAY),
      status: 'rejected',
      reviewNote: 'Thành viên Đặng Thu Trang đủ 14 tuổi, cần bổ sung số CCCD.',
      before: [mem('e1', 'Đặng Công Dũng', '08/08/1980', 'owner', '079080006612')],
      after: [
        mem('e1', 'Đặng Công Dũng', '08/08/1980', 'owner', '079080006612'),
        mem('e2', 'Đặng Thu Trang', '17/04/2011', 'child'),
      ],
    },
  ];
}

// ───────────── Bầu cử ─────────────

const CANDIDATES: Candidate[] = [
  { id: 'c1', name: 'Võ Thị Thanh Tâm', apartment: 'A-12.04', bio: 'Kế toán trưởng, 8 năm sống tại Khuông Việt. Ưu tiên minh bạch thu chi quỹ bảo trì và công khai báo cáo hằng quý.' },
  { id: 'c2', name: 'Huỳnh Đức Thịnh', apartment: 'B-08.11', bio: 'Kỹ sư xây dựng. Đề xuất lập kế hoạch bảo trì thang máy và chống thấm tầng hầm theo lộ trình 3 năm.' },
  { id: 'c3', name: 'Ngô Bảo Ngọc', apartment: 'A-03.02', bio: 'Giáo viên tiểu học. Muốn mở rộng sân chơi trẻ em và tổ chức sinh hoạt cộng đồng định kỳ.' },
  { id: 'c4', name: 'Trương Minh Quân', apartment: 'B-15.06', bio: 'Chủ doanh nghiệp nhỏ. Tập trung vào an ninh: camera hành lang, quản lý thẻ ra vào và khách.' },
  { id: 'c5', name: 'Lý Hoàng Yến', apartment: 'A-09.10', bio: 'Luật sư. Hỗ trợ cư dân về nội quy, hợp đồng dịch vụ và quyền lợi khi có tranh chấp.' },
];

export interface StaffNotification {
  id: string;
  title: string;
  body: string;
  at: Date;
  read: boolean;
  link: string;
}

@Injectable({ providedIn: 'root' })
export class DemoStore {
  readonly buildings = BUILDINGS;
  readonly apartments = signal(buildApartments());
  readonly invoices = signal(buildInvoices(this.apartments()));
  readonly revenue = buildRevenue();
  readonly readings = signal(buildReadings(this.apartments()));
  readonly requests = signal(buildRequests());
  readonly vehicles = signal(buildVehicles(this.apartments()));
  readonly guests = signal(buildGuests(this.apartments()));
  readonly chatRooms = signal(buildChat().rooms);
  readonly messages = signal(buildChat().messages);
  readonly declarations = signal(buildDeclarations());
  readonly currentPeriod = currentPeriod;
  readonly technicians = TECHS;

  readonly household: Record<string, Member[]> = {
    'A-05.03': buildDeclarations()[0].before,
  };

  /** Nhân khẩu của một căn (sinh ổn định theo mã căn khi chưa có dữ liệu thật). */
  membersOf(code: string): Member[] {
    if (this.household[code]) return this.household[code];
    const a = this.apartments().find((x) => x.code === code);
    if (!a || !a.owner || a.residents === 0) return [];
    const r = rng([...code].reduce((s, c) => s + c.charCodeAt(0) * 31, 7));
    const family = a.owner.split(' ')[0];
    const rels: Member['relation'][] = ['spouse', 'child', 'child', 'parent', 'sibling'];
    const year = 1965 + Math.floor(r() * 30);
    const members: Member[] = [
      { id: `${code}-0`, fullName: a.owner, birthDate: new Date(year, Math.floor(r() * 12), 1 + Math.floor(r() * 27)), relation: 'owner', idNumber: `0790${year % 100}00${Math.floor(r() * 9000 + 1000)}` },
    ];
    for (let i = 1; i < a.residents; i++) {
      const relation = rels[i - 1];
      const by = relation === 'child' ? year + 24 + Math.floor(r() * 10) : relation === 'parent' ? year - 27 : year + Math.floor(r() * 4);
      const female = r() < 0.5;
      const given = female ? `${DEM_NU[Math.floor(r() * 10)]} ${TEN_NU[Math.floor(r() * 16)]}` : `${DEM_NAM[Math.floor(r() * 10)]} ${TEN_NAM[Math.floor(r() * 16)]}`;
      const surname = relation === 'spouse' || relation === 'parent' ? HO[Math.floor(r() * HO.length)] : family;
      members.push({
        id: `${code}-${i}`,
        fullName: `${surname} ${given}`,
        birthDate: new Date(by, Math.floor(r() * 12), 1 + Math.floor(r() * 27)),
        relation,
        idNumber: now.getFullYear() - by >= 14 ? `0791${by % 100}00${Math.floor(r() * 9000 + 1000)}` : undefined,
      });
    }
    return members;
  }

  // Bầu cử
  readonly election = {
    title: 'Bầu ban quản trị nhiệm kỳ 2027–2029',
    seats: 3,
    startAt: ago(DAY),
    endAt: new Date(now.getTime() + (2 * DAY + 312) * 60000),
    totalApartments: 320,
  };
  readonly candidates = signal(CANDIDATES);
  readonly votes = signal<Record<string, number>>({ c1: 86, c2: 74, c3: 51, c4: 63, c5: 40 });
  readonly ballots = signal(142);

  readonly notifications = signal<StaffNotification[]>([
    { id: 'n1', title: 'Phản ánh gấp PA-0141', body: 'Thang máy số 3 Block B kêu lạ khi dừng tầng · B-12.06', at: ago(35), read: false, link: '/admin/requests' },
    { id: 'n2', title: 'Kê khai mới chờ duyệt', body: 'A-05.03 · Nguyễn Văn Minh gửi bản kê khai kỳ II/2026', at: ago(50), read: false, link: '/admin/declarations' },
    { id: 'n3', title: 'Tin nhắn hỗ trợ mới', body: 'B-12.06 · Trương Thị Hồng: Mong BQL kiểm tra sớm giúp.', at: ago(38), read: false, link: '/admin/chat' },
    { id: 'n4', title: '6 đăng ký xe chờ duyệt', body: 'Có đăng ký xe mới từ 6 căn hộ', at: ago(5 * 60), read: true, link: '/admin/vehicles' },
  ]);

  readonly unreadCount = computed(() => this.notifications().filter((n) => !n.read).length);

  markAllRead() {
    this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  // ── Thao tác ──

  updateRequest(code: string, patch: Partial<MaintenanceRequest>, note?: string) {
    this.requests.update((list) =>
      list.map((r) => {
        if (r.code !== code) return r;
        const status = patch.status ?? r.status;
        const history = status !== r.status ? [...r.history, { status, at: new Date(), note }] : r.history;
        return { ...r, ...patch, history };
      }),
    );
  }

  sendMessage(roomId: string, content: string) {
    this.messages.update((list) => [
      ...list,
      { id: `m${Date.now()}`, roomId, sender: 'Ban quản lý', content, at: new Date(), mine: true },
    ]);
  }

  markRoomRead(roomId: string) {
    this.chatRooms.update((rooms) => rooms.map((r) => (r.id === roomId ? { ...r, unread: 0 } : r)));
  }

  reviewDeclaration(id: string, status: 'approved' | 'rejected', reviewNote?: string) {
    this.declarations.update((list) => list.map((d) => (d.id === id ? { ...d, status, reviewNote } : d)));
  }

  saveReadings(rows: MeterReading[]) {
    this.readings.set(rows);
  }

  setInvoiceStatus(code: string, status: Invoice['status']) {
    this.invoices.update((list) =>
      list.map((i) =>
        i.code === code ? { ...i, status, paidAt: status === 'paid' ? new Date() : i.paidAt, method: status === 'paid' ? 'Tiền mặt' : i.method } : i,
      ),
    );
  }

  /** Giả lập phiếu từ căn khác đến realtime (thay bằng STOMP /topic/elections/{id}). */
  simulateBallot(seed: number) {
    const ids = this.candidates().map((c) => c.id);
    const chosen = new Set([ids[seed % ids.length], ids[(seed * 3 + 1) % ids.length]]);
    this.votes.update((v) => Object.fromEntries(Object.entries(v).map(([k, n]) => [k, n + (chosen.has(k) ? 1 : 0)])));
    this.ballots.update((n) => n + 1);
  }

  addCandidate(c: Candidate) {
    this.candidates.update((list) => [...list, c]);
    this.votes.update((v) => ({ ...v, [c.id]: 0 }));
  }

  removeCandidate(id: string) {
    this.candidates.update((list) => list.filter((c) => c.id !== id));
  }

  // ── Bổ sung dữ liệu cho 8 màn hình quản trị & Web cư dân ──

  readonly buildingList = signal<Building[]>([...BUILDINGS]);

  addBuilding(b: Building) {
    this.buildingList.update((list) => [...list, b]);
  }
  updateBuilding(code: string, patch: Partial<Building>) {
    this.buildingList.update((list) => list.map((b) => (b.code === code ? { ...b, ...patch } : b)));
  }
  removeBuilding(code: string) {
    this.buildingList.update((list) => list.filter((b) => b.code !== code));
  }

  readonly residentRecords = signal<ResidentRecord[]>([
    { id: 'r1', apartment: 'A-05.03', fullName: 'Nguyễn Văn Minh', birthDate: new Date(1988, 3, 14), gender: 'Nam', idNumber: '079088001234', phone: '0903 412 678', email: 'minh.nguyen@gmail.com', relation: 'owner', householdHead: true, moveInDate: new Date(2023, 5, 1) },
    { id: 'r2', apartment: 'A-05.03', fullName: 'Trần Thị Thu Trang', birthDate: new Date(1990, 8, 22), gender: 'Nữ', idNumber: '079190005678', phone: '0908 214 900', relation: 'spouse', householdHead: false, moveInDate: new Date(2023, 5, 1) },
    { id: 'r3', apartment: 'A-05.03', fullName: 'Nguyễn Gia Bảo', birthDate: new Date(2016, 1, 8), gender: 'Nam', relation: 'child', householdHead: false, moveInDate: new Date(2023, 5, 1) },
    { id: 'r4', apartment: 'A-05.01', fullName: 'Phạm Quốc Hưng', birthDate: new Date(1982, 10, 5), gender: 'Nam', idNumber: '079082004512', phone: '0912 345 678', relation: 'owner', householdHead: true, moveInDate: new Date(2022, 2, 15) },
    { id: 'r5', apartment: 'A-05.01', fullName: 'Lê Mỹ Linh', birthDate: new Date(1985, 6, 19), gender: 'Nữ', idNumber: '079185009821', phone: '0918 765 432', relation: 'spouse', householdHead: false, moveInDate: new Date(2022, 2, 15) },
    { id: 'r6', apartment: 'B-12.06', fullName: 'Trương Thị Hồng', birthDate: new Date(1979, 4, 27), gender: 'Nữ', idNumber: '079179003344', phone: '0938 661 234', relation: 'owner', householdHead: true, moveInDate: new Date(2021, 9, 10) },
    { id: 'r7', apartment: 'A-08.04', fullName: 'Đặng Hoàng Phúc', birthDate: new Date(1991, 11, 2), gender: 'Nam', idNumber: '079091007788', phone: '0977 889 900', relation: 'owner', householdHead: true, moveInDate: new Date(2024, 0, 12) },
    { id: 'r8', apartment: 'B-03.02', fullName: 'Võ Thanh Tâm', birthDate: new Date(1986, 7, 11), gender: 'Nam', idNumber: '079086002211', phone: '0909 551 772', relation: 'owner', householdHead: true, moveInDate: new Date(2023, 8, 20) },
  ]);

  addResident(r: ResidentRecord) {
    this.residentRecords.update((list) => {
      const updated = r.householdHead
        ? list.map((x) => (x.apartment === r.apartment ? { ...x, householdHead: false } : x))
        : list;
      return [r, ...updated];
    });
  }
  updateResident(id: string, patch: Partial<ResidentRecord>) {
    this.residentRecords.update((list) => {
      const target = list.find((x) => x.id === id);
      return list.map((x) => {
        if (x.id === id) return { ...x, ...patch };
        if (patch.householdHead && target && x.apartment === target.apartment) {
          return { ...x, householdHead: false };
        }
        return x;
      });
    });
  }
  removeResident(id: string) {
    this.residentRecords.update((list) => list.filter((x) => x.id !== id));
  }

  readonly userAccounts = signal<UserAccount[]>([
    { id: 'u1', username: 'quanly', fullName: 'Lê Thị Thu Hà', roles: ['MANAGER'], phone: '0901 100 001', email: 'ha.le@khuongviet.vn', enabled: true, createdAt: ago(180 * DAY) },
    { id: 'u2', username: 'ketoan', fullName: 'Nguyễn Thị Mai Anh', roles: ['ACCOUNTANT'], phone: '0901 100 002', email: 'anh.nguyen@khuongviet.vn', enabled: true, createdAt: ago(180 * DAY) },
    { id: 'u3', username: 'kythuat', fullName: 'Trần Văn Hùng', roles: ['TECHNICIAN'], phone: '0901 100 003', email: 'hung.tran@khuongviet.vn', enabled: true, createdAt: ago(150 * DAY) },
    { id: 'u4', username: 'baove', fullName: 'Phạm Công Dũng', roles: ['SECURITY'], phone: '0901 100 004', email: 'dung.pham@khuongviet.vn', enabled: true, createdAt: ago(150 * DAY) },
    { id: 'u5', username: 'bqt.phuc', fullName: 'Đặng Hoàng Phúc', roles: ['BOARD', 'RESIDENT'], apartment: 'A-08.04', phone: '0977 889 900', email: 'phuc.dang@gmail.com', enabled: true, createdAt: ago(120 * DAY) },
    { id: 'u6', username: 'cudan', fullName: 'Nguyễn Văn Minh', roles: ['RESIDENT'], apartment: 'A-05.03', phone: '0903 412 678', email: 'minh.nguyen@gmail.com', enabled: true, createdAt: ago(100 * DAY) },
    { id: 'u7', username: 'hong.b1206', fullName: 'Trương Thị Hồng', roles: ['RESIDENT'], apartment: 'B-12.06', phone: '0938 661 234', enabled: true, createdAt: ago(90 * DAY) },
    { id: 'u8', username: 'hung.a0501', fullName: 'Phạm Quốc Hưng', roles: ['RESIDENT'], apartment: 'A-05.01', phone: '0912 345 678', enabled: false, createdAt: ago(60 * DAY) },
  ]);

  addUserAccount(u: UserAccount) {
    this.userAccounts.update((list) => [u, ...list]);
  }
  updateUserAccount(id: string, patch: Partial<UserAccount>) {
    this.userAccounts.update((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  readonly feeTypes = signal<FeeType[]>([
    { id: 'f1', code: 'PQL', name: 'Phí quản lý vận hành', calcMethod: 'PER_M2', unitPrice: 12000, unit: 'đ/m²/tháng', active: true },
    { id: 'f2', code: 'DIEN', name: 'Tiền điện sinh hoạt', calcMethod: 'ELECTRIC_TIERED', unitPrice: 1984, unit: 'đ/kWh', tiers: '50:1984,50:2050,100:2380,100:2998,100:3350,0:3460', active: true },
    { id: 'f3', code: 'NUOC', name: 'Tiền nước sạch', calcMethod: 'METERED', unitPrice: 14500, unit: 'đ/m³', active: true },
    { id: 'f4', code: 'XE_MAY', name: 'Phí gửi xe máy', calcMethod: 'PER_VEHICLE', unitPrice: 120000, unit: 'đ/xe/tháng', vehicleType: 'motorbike', active: true },
    { id: 'f5', code: 'O_TO', name: 'Phí gửi ô tô', calcMethod: 'PER_VEHICLE', unitPrice: 1200000, unit: 'đ/xe/tháng', vehicleType: 'car', active: true },
    { id: 'f6', code: 'RAC', name: 'Phí vệ sinh & thu gom rác', calcMethod: 'FIXED', unitPrice: 45000, unit: 'đ/căn/tháng', active: true },
  ]);

  addFeeType(f: FeeType) {
    this.feeTypes.update((list) => [...list, f]);
  }
  updateFeeType(id: string, patch: Partial<FeeType>) {
    this.feeTypes.update((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }

  readonly announcements = signal<Announcement[]>([
    {
      id: 'an1',
      title: 'Lịch bảo trì định kỳ thang máy Block A',
      content: 'Ban quản lý thông báo lịch bảo trì kỹ thuật thang máy số 1 & 2 Block A vào sáng thứ Bảy từ 08:30 đến 11:30. Quý cư dân vui lòng sử dụng thang số 3 và thang hàng trong thời gian trên.',
      scope: 'BUILDING',
      building: 'A',
      pinned: true,
      author: 'Ban quản lý',
      createdAt: ago(4 * 60),
    },
    {
      id: 'an2',
      title: 'Mở đợt kê khai nhân khẩu định kỳ kỳ II/2026',
      content: 'Đề nghị các chủ hộ kiểm tra và cập nhật danh sách nhân khẩu đang cư trú tại căn hộ trước ngày 31/12/2026 trên mục Kê khai để phục vụ công tác đăng ký tạm trú.',
      scope: 'ALL',
      pinned: true,
      author: 'Ban quản trị',
      createdAt: ago(DAY),
    },
    {
      id: 'an3',
      title: 'Thông báo phun thuốc diệt côn trùng khu vực khuôn viên',
      content: 'Đội vệ sinh môi trường sẽ tiến hành phun khử khuẩn và diệt côn trùng tại tầng trệt, hầm xe B1-B2 và công viên nội khu vào 14:00 ngày Chủ Nhật.',
      scope: 'ALL',
      pinned: false,
      author: 'Ban quản lý',
      createdAt: ago(3 * DAY),
    },
    {
      id: 'an4',
      title: 'Vệ sinh hành lang & hệ thống thông gió tầng 5 Block A',
      content: 'Đội vệ sinh sẽ tổng vệ sinh khu vực hành lang tầng 5 Block A từ 09:00 đến 11:00 ngày mai. Mong quý cư dân không để vật dụng ngoài hành lang.',
      scope: 'FLOOR',
      building: 'A',
      floor: 5,
      pinned: false,
      author: 'Ban quản lý',
      createdAt: ago(5 * DAY),
    },
  ]);

  addAnnouncement(a: Announcement) {
    this.announcements.update((list) => [a, ...list]);
  }
  togglePinAnnouncement(id: string) {
    this.announcements.update((list) => list.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)));
  }
  removeAnnouncement(id: string) {
    this.announcements.update((list) => list.filter((a) => a.id !== id));
  }

  readonly vehicleRecords = signal<VehicleRecord[]>([
    { id: 'v1', apartment: 'A-05.03', vehicleType: 'motorbike', plateNumber: '59P2-481.29', brand: 'Honda SH 150i', color: 'Trắng', ownerName: 'Nguyễn Văn Minh', cardNumber: 'KV-M-0218', status: 'approved', createdAt: ago(90 * DAY) },
    { id: 'v2', apartment: 'A-05.03', vehicleType: 'car', plateNumber: '51K-712.88', brand: 'Mazda CX-5', color: 'Đỏ', ownerName: 'Nguyễn Văn Minh', cardNumber: 'KV-C-0045', status: 'approved', createdAt: ago(85 * DAY) },
    { id: 'v3', apartment: 'A-05.03', vehicleType: 'electricBike', plateNumber: '59MĐ1-092.14', brand: 'VinFast Klara S', color: 'Xanh rêu', ownerName: 'Trần Thị Thu Trang', status: 'pending', createdAt: ago(6 * 60) },
    { id: 'v4', apartment: 'B-12.06', vehicleType: 'motorbike', plateNumber: '59T1-903.44', brand: 'Honda Vision', color: 'Đen nhám', ownerName: 'Trương Thị Hồng', status: 'pending', createdAt: ago(12 * 60) },
    { id: 'v5', apartment: 'A-08.04', vehicleType: 'car', plateNumber: '51H-524.19', brand: 'Toyota Camry', color: 'Đen', ownerName: 'Đặng Hoàng Phúc', cardNumber: 'KV-C-0061', status: 'approved', createdAt: ago(40 * DAY) },
    { id: 'v6', apartment: 'B-03.02', vehicleType: 'motorbike', plateNumber: '59X3-112.05', brand: 'Yamaha Grande', color: 'Kem', ownerName: 'Võ Thanh Tâm', status: 'rejected', rejectReason: 'Ảnh cà-vẹt mờ, vui lòng chụp rõ biển số.', createdAt: ago(2 * DAY) },
  ]);

  addVehicle(v: VehicleRecord) {
    this.vehicleRecords.update((list) => [v, ...list]);
  }
  reviewVehicle(id: string, status: VehicleStatus, cardNumber?: string, rejectReason?: string) {
    this.vehicleRecords.update((list) =>
      list.map((v) => (v.id === id ? { ...v, status, cardNumber: cardNumber ?? v.cardNumber, rejectReason } : v)),
    );
  }

  readonly guestRecords = signal<GuestRecord[]>([
    { id: 'g1', apartment: 'A-05.03', registeredBy: 'Nguyễn Văn Minh', fullName: 'Lê Hoàng Nam', idNumber: '079087004411', phone: '0909 123 456', plateNumber: '59P1-223.18', visitDate: now, note: 'Người thân ghé thăm', status: 'checkedIn', checkInAt: ago(95) },
    { id: 'g2', apartment: 'A-05.03', registeredBy: 'Nguyễn Văn Minh', fullName: 'Phạm Minh Tuấn', phone: '0913 778 221', visitDate: now, note: 'Giao lắp máy lọc nước', status: 'registered' },
    { id: 'g3', apartment: 'B-12.06', registeredBy: 'Trương Thị Hồng', fullName: 'Nguyễn Thị Lan', idNumber: '079184009912', phone: '0932 441 889', visitDate: now, note: 'Khách gia đình', status: 'registered' },
    { id: 'g4', apartment: 'A-08.04', registeredBy: 'Đặng Hoàng Phúc', fullName: 'Trần Quốc Bảo', plateNumber: '51G-884.12', visitDate: ago(DAY), note: 'Đối tác', status: 'checkedOut', checkInAt: ago(DAY + 180), checkOutAt: ago(DAY + 45) },
  ]);

  addGuest(g: GuestRecord) {
    this.guestRecords.update((list) => [g, ...list]);
  }
  updateGuestStatus(id: string, status: GuestRecord['status']) {
    this.guestRecords.update((list) =>
      list.map((g) => {
        if (g.id !== id) return g;
        return {
          ...g,
          status,
          checkInAt: status === 'checkedIn' ? new Date() : g.checkInAt,
          checkOutAt: status === 'checkedOut' ? new Date() : g.checkOutAt,
        };
      }),
    );
  }

  readonly amenities = signal<Amenity[]>([
    { id: 'am1', name: 'Khu BBQ sân vườn', description: 'Không gian nướng ngoài trời có bếp than, bàn ghế cho tối đa 15 người.', location: 'Tầng trệt · Khu công viên nội khu', openTime: '09:00', closeTime: '21:00', maxHours: 3, pricePerHour: 150000, active: true },
    { id: 'am2', name: 'Phòng sinh hoạt cộng đồng', description: 'Phòng điều hòa phục vụ họp nhóm, sinh nhật gia đình, sức chứa 40 khách.', location: 'Tầng 2 · Block A', openTime: '08:00', closeTime: '22:00', maxHours: 4, pricePerHour: 200000, active: true },
    { id: 'am3', name: 'Sân cầu lông ngoài trời', description: 'Sân tiêu chuẩn có đèn chiếu sáng buổi tối.', location: 'Tầng trệt · Phía sau Block B', openTime: '06:00', closeTime: '21:00', maxHours: 2, pricePerHour: 80000, active: true },
    { id: 'am4', name: 'Phòng Gym & Yoga', description: 'Khu tập luyện dành riêng cho cư dân Khuông Việt.', location: 'Tầng 2 · Block B', openTime: '06:00', closeTime: '21:00', maxHours: 2, pricePerHour: 0, active: true },
  ]);

  readonly amenityBookings = signal<AmenityBooking[]>([
    { id: 'bk1', amenityId: 'am1', amenityName: 'Khu BBQ sân vườn', apartment: 'A-05.03', userName: 'Nguyễn Văn Minh', date: now.toISOString().slice(0, 10), startTime: '18:00', endTime: '20:00', status: 'confirmed', note: 'Tiệc gia đình 10 người' },
    { id: 'bk2', amenityId: 'am3', amenityName: 'Sân cầu lông ngoài trời', apartment: 'A-08.04', userName: 'Đặng Hoàng Phúc', date: now.toISOString().slice(0, 10), startTime: '17:00', endTime: '19:00', status: 'confirmed' },
    { id: 'bk3', amenityId: 'am2', amenityName: 'Phòng sinh hoạt cộng đồng', apartment: 'B-12.06', userName: 'Trương Thị Hồng', date: now.toISOString().slice(0, 10), startTime: '14:00', endTime: '16:00', status: 'confirmed', note: 'Họp CLB dưỡng sinh' },
  ]);

  addAmenity(a: Amenity) {
    this.amenities.update((list) => [...list, a]);
  }
  updateAmenity(id: string, patch: Partial<Amenity>) {
    this.amenities.update((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }
  addBooking(b: AmenityBooking): { ok: boolean; error?: string } {
    const conflict = this.amenityBookings().some(
      (x) =>
        x.status === 'confirmed' &&
        x.amenityId === b.amenityId &&
        x.date === b.date &&
        x.startTime < b.endTime &&
        b.startTime < x.endTime,
    );
    if (conflict) return { ok: false, error: 'Khung giờ này đã có cư dân đặt. Vui lòng chọn giờ khác.' };
    this.amenityBookings.update((list) => [b, ...list]);
    return { ok: true };
  }
  cancelBooking(id: string) {
    this.amenityBookings.update((list) => list.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)));
  }

  readonly surveys = signal<Survey[]>([
    {
      id: 'sv1',
      title: 'Khảo sát chất lượng dịch vụ vệ sinh & an ninh quý IV/2026',
      description: 'Ý kiến của quý cư dân giúp Ban quản trị đánh giá đơn vị vận hành trước kỳ gia hạn hợp đồng.',
      startAt: ago(2 * DAY),
      endAt: new Date(now.getTime() + 5 * DAY * 60000),
      anonymous: true,
      responsesCount: 118,
      answeredByMe: false,
      questions: [
        { id: 'q1', text: 'Mức độ hài lòng của bạn về công tác vệ sinh hành lang & hầm xe?', type: 'single', options: ['Rất hài lòng', 'Hài lòng', 'Bình thường', 'Chưa hài lòng'], required: true },
        { id: 'q2', text: 'Khu vực nào cần cải thiện thêm?', type: 'multiple', options: ['Hầm xe B1/B2', 'Thang máy', 'Khu vực công viên', 'Sảnh lễ tân'], required: false },
        { id: 'q3', text: 'Đề xuất khác gửi Ban quản trị', type: 'text', options: [], required: false },
      ],
    },
    {
      id: 'sv2',
      title: 'Lấy ý kiến lắp đặt thêm trạm sạc xe điện tầng hầm B1',
      description: 'Khảo sát nhu cầu sử dụng xe máy điện và ô tô điện của cư dân để bố trí khu vực sạc an toàn PCCC.',
      startAt: ago(5 * DAY),
      endAt: new Date(now.getTime() + 10 * DAY * 60000),
      anonymous: false,
      responsesCount: 94,
      answeredByMe: false,
      questions: [
        { id: 'q4', text: 'Gia đình bạn hiện có hoặc dự định sử dụng xe điện trong 12 tháng tới?', type: 'single', options: ['Đang sử dụng xe máy điện', 'Đang sử dụng ô tô điện', 'Dự định mua trong năm tới', 'Chưa có nhu cầu'], required: true },
        { id: 'q5', text: 'Bạn đồng ý phương án bố trí khu sạc riêng có giám sát nhiệt tự động?', type: 'single', options: ['Đồng ý', 'Cần thêm thông tin PCCC', 'Không đồng ý'], required: true },
      ],
    },
  ]);

  submitSurveyResponse(id: string) {
    this.surveys.update((list) =>
      list.map((s) => (s.id === id ? { ...s, answeredByMe: true, responsesCount: s.responsesCount + 1 } : s)),
    );
  }

  readonly myVotedElection = signal<string[] | null>(null);
  castResidentVote(candidateIds: string[]) {
    if (this.myVotedElection()) return;
    this.myVotedElection.set(candidateIds);
    this.votes.update((v) =>
      Object.fromEntries(Object.entries(v).map(([k, n]) => [k, n + (candidateIds.includes(k) ? 1 : 0)])),
    );
    this.ballots.update((n) => n + 1);
  }

  addMaintenanceRequest(req: MaintenanceRequest) {
    this.requests.update((list) => [req, ...list]);
  }
}
