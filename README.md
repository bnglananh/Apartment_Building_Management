# Hệ thống Quản lý Chung cư Khuông Việt

Ứng dụng monorepo quản lý vận hành chung cư **Khuông Việt Residence** (341–343 Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM), gồm **Backend REST/WebSocket API**, **Web quản trị & Web cư dân**, và **Mobile App cư dân**.

---

## 1. Kiến trúc & Công nghệ

| Thành phần | Thư mục | Công nghệ chính | Cổng mặc định |
|---|---|---|---|
| **Backend API** | `backend/` | Java 21, Spring Boot 3.3.5, Spring Security (JWT), Spring Data JPA, WebSocket STOMP, MySQL 8 / H2 (dev), OpenAPI/Swagger | `8080` |
| **Web (Admin + Cư dân)** | `frontend/` | Angular 22 (Standalone Components, Signals), ng-zorro-antd 22, Lucide Icons, SCSS design tokens | `4200` |
| **Mobile App (Cư dân)** | `mobile/` | Flutter (Dart ^3.10.7), Material 3, Google Fonts, Lucide Icons, Image Picker, STOMP WebSocket client | Emulator / Device |
| **Tài liệu** | `docs/` | Cấu trúc thư mục, Use Case & ERD, Design Tokens (`design-tokens.json`) | — |

---

## 2. Cấu trúc thư mục

```text
Apartment_Building_Management/
├── backend/              # Spring Boot 3 API (26 Entity, 24 Repository, 17 Controller)
├── frontend/             # Angular 22: cổng /admin (17 màn hình) & cổng /resident (13 màn hình)
├── mobile/               # Flutter app dành cho cư dân (Android / iOS / Web / Desktop)
├── docs/                 # Tài liệu nghiệp vụ, ERD, Use Case, design-tokens.json
├── agents/               # Hướng dẫn & design prompt cho AI coding agent
├── docker-compose.yml    # MySQL 8 + phpMyAdmin chạy local
└── README.md
```

Chi tiết xem thêm tại [docs/CAU_TRUC_THU_MUC.md](docs/CAU_TRUC_THU_MUC.md) và [docs/USE_CASE_ERD.md](docs/USE_CASE_ERD.md).

---

## 3. Tính năng chính

### Phân quyền vai trò
- **Admin / Ban quản lý (`ADMIN` / `MANAGER`)**: vận hành toàn bộ hệ thống.
- **Kế toán (`ACCOUNTANT`)**: loại phí, chỉ số điện nước, sinh hóa đơn kỳ, xác nhận thanh toán.
- **Kỹ thuật (`TECHNICIAN`)**: nhận và cập nhật tiến độ phản ánh / sửa chữa.
- **Bảo vệ (`SECURITY`)**: duyệt đăng ký xe, cấp thẻ từ, check-in/check-out khách.
- **Ban quản trị (`BOARD`)**: đăng thông báo, kênh chat chung tòa, khảo sát, xem thống kê.
- **Cư dân & Chủ hộ (`RESIDENT`)**: hóa đơn, thanh toán online (VNPay / mock), phản ánh, xe, khách, đặt tiện ích, chat, khảo sát; chủ hộ được **kê khai nhân khẩu** và **bỏ phiếu bầu BQT**.

### Cổng Web quản trị (`/admin`)
- **Tổng quan**: KPI, doanh thu theo kỳ, công nợ, phản ánh tồn.
- **Căn hộ & Cư dân**: Tòa nhà, Căn hộ (bảng & sơ đồ tầng + chi tiết căn hộ), Nhân khẩu (chỉ định chủ hộ), Tài khoản & phân quyền.
- **Tài chính**: Loại phí (cố định, theo m², điện bậc thang, nước, theo xe), Nhập chỉ số điện nước, Hóa đơn.
- **Vận hành**: Phản ánh (bảng & Kanban), Duyệt xe & cấp thẻ từ, Khách ra vào (check-in/out), Tiện ích & lịch đặt.
- **Cộng đồng**: Thông báo (toàn chung cư / tòa / tầng / căn, ghim), Chat 3 cột realtime, Kê khai nhân khẩu (**Danh sách từng căn hộ + Duyệt nhanh + Drawer đối chiếu chi tiết trước/sau**), Tạo khảo sát, Bầu cử BQT realtime.

### Cổng Web cư dân (`/resident`) & Mobile App (`mobile/`)
- Trang chủ tổng quan căn hộ & hóa đơn kỳ hiện tại.
- Hóa đơn (danh sách, chi tiết, thanh toán VNPay / giả lập).
- Gửi phản ánh kèm ảnh, theo dõi timeline tiến độ, đánh giá sau hoàn thành.
- Bảng tin & thông báo cá nhân realtime.
- Đăng ký xe, đăng ký khách đến thăm, đặt tiện ích (tự động chặn trùng giờ).
- Chat cộng đồng (kênh tòa chỉ đọc, nhóm tầng, nhắn trực tiếp BQL).
- Kê khai nhân khẩu định kỳ, tham gia khảo sát, bỏ phiếu bầu cử BQT realtime.
- Hồ sơ cá nhân & đổi mật khẩu.

### Hệ thống thiết kế (Design System)
Đồng bộ Web & Mobile qua [docs/design-tokens.json](docs/design-tokens.json) với phong cách phẳng, ấm áp:
- Tông chính: `espresso` (`#3B2A20`), `walnut` (`#6B4F3A`), `ivory` (`#FAF7F2`), `linen` (`#F3ECE1`), `sand` (`#E8DCC8`), `sage` (`#5F6F52`).
- Màu nhấn gold: `#B8924A` cho đường kẻ/biểu đồ/vạch chỉ báo; **badge & nhãn có chữ trên nền gold** sử dụng bộ token độ tương phản cao (`goldSurface: #EAD29F`, `goldBorder: #C9A65E`, `onGold: #2A1C14` — đạt 10.6:1).
- Font chữ: `Playfair Display` (tiêu đề/KPI) & `Be Vietnam Pro` (nội dung, số tabular).

---

## 4. Hướng dẫn cài đặt & chạy local

### Yêu cầu môi trường
- **Java 21** + **Maven 3.9+** (chạy Backend)
- **Node.js 20+** & **npm** (chạy Web Angular)
- **Flutter 3.10+** (chạy App cư dân)
- **Docker Desktop** (tùy chọn, nếu dùng MySQL 8)

---

### A. Chạy Backend (Spring Boot 3)

**Cách 1 — Chạy nhanh với H2 in-memory (không cần MySQL/Docker):**
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

**Cách 2 — Chạy với MySQL 8 qua Docker:**
```bash
docker compose up -d
cd backend
mvn spring-boot:run
```

- API base URL: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- phpMyAdmin (khi chạy Docker): `http://localhost:8081` (`root` / `root`)
- Chạy unit test:
  ```bash
  cd backend
  mvn test
  ```

---

### B. Chạy Web (Angular — `/admin` & `/resident`)

```bash
cd frontend
npm install
npm start
```

- Truy cập: `http://localhost:4200`
- `npm start` tự dùng `proxy.conf.json` chuyển `/api`, `/ws`, `/uploads` sang `http://localhost:8080`.
- Build production: `npm run build`.

---

### C. Chạy Mobile App (Flutter)

```bash
cd mobile
flutter pub get
flutter run
```

- **Android Emulator** mặc định gọi `http://10.0.2.2:8080`.
- **iOS Simulator / Desktop / Web** mặc định gọi `http://localhost:8080`.
- **Thiết bị thật cùng mạng Wi-Fi:**
  ```bash
  flutter run --dart-define=API_BASE_URL=http://<IP_MAY_TINH>:8080
  ```
- Kiểm tra tĩnh: `flutter analyze`.

---

## 5. Tài khoản demo

Khi Backend chạy (`DataSeeder`), hệ thống tự tạo các tài khoản mẫu với mật khẩu chung **`password123`**:

| Username | Vai trò | Căn hộ |
|---|---|---|
| `quanly` | Ban quản lý (`ADMIN`) | — |
| `ketoan` | Kế toán (`ACCOUNTANT`) | — |
| `kythuat` | Kỹ thuật (`TECHNICIAN`) | — |
| `baove` | Bảo vệ (`SECURITY`) | — |
| `bqt` | Ban quản trị (`BOARD`, `RESIDENT`) | `A-08.04` |
| `cudan` | Cư dân / Chủ hộ (`RESIDENT`) | `A-05.03` |

> **Chế độ demo (offline):** Khi Backend chưa chạy, màn hình đăng nhập trên Web và Mobile sẽ tự động fallback sang dữ liệu demo cục bộ để xem trước giao diện.

---

## 6. Trạng thái hiện tại & Lộ trình tiếp theo

- [x] Hoàn thiện **26 Entity, 24 Repository, 17 Controller** phía Backend (JWT, STOMP WebSocket, tính điện bậc thang, sinh hóa đơn idempotent, VNPay HMAC-SHA512, scheduler tự động quá hạn hóa đơn & mở/đóng bầu cử).
- [x] Hoàn thiện toàn bộ **17 màn hình Web quản trị** (`/admin/**`), bao gồm màn Kê khai nhân khẩu 2 chế độ (Danh sách từng căn hộ + Duyệt nhanh + Drawer chi tiết).
- [x] Hoàn thiện toàn bộ **13 màn hình Web cư dân** (`/resident/**`).
- [x] Rà soát và khắc phục độ tương phản chữ trên nền gold ở cả Web và Mobile.
- [x] Tích hợp tầng gọi API/STOMP (`ApiService`, `StompService`, `ApiClient`, `KvStompClient`, `AuthProvider`, `NotificationProvider`) và đăng nhập thật qua `/api/auth/login`.
- [ ] **Tiếp theo:** Chuyển toàn bộ các màn hình nghiệp vụ trên Web và Mobile từ `DemoStore` sang gọi dữ liệu thật từ Backend API & STOMP realtime.
