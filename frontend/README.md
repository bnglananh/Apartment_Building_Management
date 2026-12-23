# Khuông Việt Residence — Web App (Angular 22)

Ứng dụng web hợp nhất gồm **Cổng quản trị (`/admin`)** và **Cổng cư dân (`/resident`)** cho **Chung cư Khuông Việt** (1 tòa duy nhất, 16 tầng × 14 căn = 224 căn hộ, mã căn `01.01`–`16.14`).

## Công nghệ chính
- **Angular 22** (Standalone Components, Signals, Reactive Forms)
- **ng-zorro-antd 22** + **Lucide Icons**
- **STOMP WebSocket** (`StompService`) cho thông báo, chat và bầu cử realtime
- Design System đồng bộ qua [../docs/design-tokens.json](../docs/design-tokens.json) (`src/styles/_tokens.scss`)

## Phạm vi màn hình
- **Đăng nhập (`/login`)**: xác thực trực tiếp qua `POST /api/auth/login` (JWT), tự điều hướng theo vai trò.
- **Cổng quản trị (`/admin` — 17 màn hình)**:
  - Tổng quan (`dashboard`)
  - Tòa nhà (`buildings`), Căn hộ — bảng & sơ đồ 16 tầng × 14 căn (`apartments`), Nhân khẩu (`residents`), Tài khoản (`users`)
  - Loại phí (`fee-types`), Chỉ số điện nước (`meter-readings`), Hóa đơn — xác nhận Tiền mặt & VietQR (`invoices`)
  - Phản ánh — bảng & Kanban (`requests`), Xe (`vehicles`), Khách (`guests`), Tiện ích (`amenities`)
  - Thông báo (`announcements`), Chat 3 cột realtime (`chat`), Kê khai nhân khẩu — danh sách căn hộ + duyệt nhanh + drawer đối chiếu (`declarations`), Khảo sát (`surveys`), Bầu cử BQT realtime (`elections`)
- **Cổng cư dân (`/resident` — 13 màn hình)**:
  - Trang chủ (`home`), Hóa đơn — thanh toán VietQR & hướng dẫn Tiền mặt (`invoices`), Phản ánh (`requests`), Bảng tin (`announcements`), Thông báo (`notifications`), Xe (`vehicles`), Khách (`guests`), Đặt tiện ích (`bookings`), Chat (`chat`), Kê khai nhân khẩu (`declaration`), Khảo sát (`surveys`), Bầu cử BQT realtime (`elections`), Hồ sơ cá nhân (`profile`)

## Cấu trúc chính (`src/app/`)
```text
src/app/
├── core/
│   ├── format.ts              # Định dạng tiền VND, ngày giờ, kỳ thanh toán
│   ├── api/                   # api.service.ts, app-store.ts, models.ts
│   ├── auth/                  # auth.service.ts, auth.interceptor.ts, role.guard.ts
│   └── realtime/              # stomp.service.ts
├── layout/                    # admin-layout/, resident-layout/
├── shared/                    # status-badge, page-header, empty-state...
└── features/                  # auth/, admin/, resident/
```

## Cách chạy

Đảm bảo **Backend đang chạy tại `http://localhost:8080`**, sau đó:

```bash
npm install
npm start
```

- Mở trình duyệt: `http://localhost:4200`
- `npm start` dùng sẵn `proxy.conf.json` chuyển tiếp `/api`, `/ws`, `/uploads` tới `http://localhost:8080`.

## Build production
```bash
npm run build
```

Xem hướng dẫn tổng quan và tài khoản mẫu tại [../README.md](../README.md).
