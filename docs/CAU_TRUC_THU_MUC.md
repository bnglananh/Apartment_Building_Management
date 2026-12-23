# Cấu trúc thư mục — Hệ thống quản lý chung cư Khuông Việt

## 1. Tổng quan (monorepo)

```
khuong-viet/
├── backend/        # API Java 21 + Spring Boot 3 + MySQL 8
├── frontend/       # Angular: web quản trị (/admin) + web cư dân (/resident)
├── mobile/         # Flutter: app cư dân (Android/iOS)
├── agents/         # Hướng dẫn cho AI coding agent (Claude Code, Copilot...)
├── docs/           # Tài liệu nghiệp vụ, use case, ERD, API
├── docker-compose.yml   # MySQL 8 + phpMyAdmin để chạy local
├── .gitignore
└── README.md            # Hướng dẫn cài đặt & chạy toàn bộ hệ thống
```

| Thư mục | Vai trò | Chạy bằng |
|---|---|---|
| `backend/` | REST API, WebSocket (STOMP), xác thực JWT, thanh toán VietQR / Tiền mặt / VNPay, job định kỳ | `mvn spring-boot:run` (cổng 8080) |
| `frontend/` | Một app Angular, phân luồng theo vai trò sau khi đăng nhập | `npm start` (cổng 4200) |
| `mobile/` | App cư dân, gọi chung API với web cư dân | `flutter run` |
| `agents/` | Quy ước code, prompt và checklist để AI agent làm việc nhất quán từng phần | — |
| `docs/` | Tài liệu dự án | — |

---

## 2. `backend/` — Spring Boot

Kiến trúc phân lớp: **Controller → Service → Repository → Entity**, giao tiếp ra ngoài bằng **DTO (Java record)**, không trả entity trực tiếp.

```
backend/
├── pom.xml
├── Dockerfile
└── src/
    ├── main/
    │   ├── java/vn/khuongviet/apartment/
    │   │   ├── KhuongVietApplication.java      # @SpringBootApplication, @EnableScheduling
    │   │   │
    │   │   ├── config/                         # Cấu hình hạ tầng
    │   │   │   ├── AppProperties.java          # Đọc prefix "app.*" trong application.yml
    │   │   │   ├── SecurityConfig.java         # Filter chain, CORS, BCrypt, phân quyền URL
    │   │   │   ├── WebSocketConfig.java        # STOMP endpoint /ws, broker /topic /queue
    │   │   │   ├── WebConfig.java              # Phục vụ file tĩnh /uploads/**
    │   │   │   └── OpenApiConfig.java          # Swagger UI + Bearer token
    │   │   │
    │   │   ├── security/                       # Xác thực
    │   │   │   ├── JwtService.java             # Tạo / kiểm tra JWT
    │   │   │   ├── JwtAuthFilter.java          # Đọc header Authorization cho REST
    │   │   │   ├── StompAuthInterceptor.java   # Xác thực WebSocket khi CONNECT/SUBSCRIBE
    │   │   │   ├── UserPrincipal.java
    │   │   │   ├── CustomUserDetailsService.java
    │   │   │   └── SecurityUtils.java          # Lấy user đang đăng nhập
    │   │   │
    │   │   ├── common/                         # Dùng chung
    │   │   │   ├── ApiException.java
    │   │   │   └── GlobalExceptionHandler.java # Trả lỗi dạng {"message": "..."}
    │   │   │
    │   │   ├── domain/                         # JPA Entity (bảng)
    │   │   │   ├── BaseEntity.java             # id, createdAt, updatedAt
    │   │   │   ├── enums/                      # Role, InvoiceStatus, RoomType, ElectionStatus...
    │   │   │   ├── Building, Apartment, Resident, User
    │   │   │   ├── FeeType, MeterReading, Invoice, InvoiceItem, Payment
    │   │   │   ├── MaintenanceRequest, Announcement, UserNotification
    │   │   │   ├── Vehicle, Guest, Amenity, AmenityBooking
    │   │   │   ├── ChatRoom, ChatMessage
    │   │   │   ├── DeclarationCampaign, DeclarationSubmission
    │   │   │   ├── Survey, SurveyQuestion, SurveyOption, SurveyResponse, SurveyAnswer
    │   │   │   └── Election, ElectionCandidate, Ballot
    │   │   │
    │   │   ├── repository/                     # Spring Data JPA, 1 interface / entity
    │   │   │
    │   │   ├── dto/                            # Request/Response (record), gom theo nhóm nghiệp vụ
    │   │   │   ├── AuthDtos.java
    │   │   │   ├── PropertyDtos.java           # Tòa, căn hộ, nhân khẩu, tài khoản
    │   │   │   ├── BillingDtos.java            # Phí, chỉ số, hóa đơn, thanh toán
    │   │   │   ├── ServiceDtos.java            # Phản ánh, thông báo, xe, khách, tiện ích, dashboard
    │   │   │   └── CommunityDtos.java          # Chat, kê khai, khảo sát, bầu cử
    │   │   │
    │   │   ├── service/                        # Nghiệp vụ, @Transactional
    │   │   │   ├── AuthService, CurrentUserService
    │   │   │   ├── PropertyService             # Tòa / căn / nhân khẩu / tài khoản
    │   │   │   ├── BillingService              # Chỉ số, tạo hóa đơn, tính bậc thang điện
    │   │   │   ├── PaymentService              # VietQR, xác nhận tiền mặt, VNPay, thanh toán giả lập
    │   │   │   ├── RequestService              # Phản ánh & sửa chữa
    │   │   │   ├── AnnouncementService, NotificationService
    │   │   │   ├── VehicleService, GuestService, AmenityService
    │   │   │   ├── ChatService                 # Quyền vào phòng tính động
    │   │   │   ├── DeclarationService, SurveyService
    │   │   │   ├── ElectionService             # Bỏ phiếu, đếm phiếu, broadcast realtime
    │   │   │   ├── DashboardService, FileStorageService
    │   │   │   └── ScheduledJobs               # Quá hạn hóa đơn, tự mở/đóng bầu cử
    │   │   │
    │   │   ├── controller/                     # REST /api/**, 1 controller / nhóm nghiệp vụ
    │   │   │   └── ChatSocketController        # @MessageMapping("/chat/{roomId}")
    │   │   │
    │   │   └── seed/
    │   │       └── DataSeeder.java             # Dữ liệu mẫu: 1 tòa duy nhất (16 tầng × 14 căn = 224 căn), tài khoản mẫu
    │   │
    │   └── resources/
    │       ├── application.yml                 # Cấu hình chung (profiles.default: dev, VietQR, VNPay, JWT)
    │       ├── application-dev.yml             # Profile dev (mặc định): H2 in-memory chạy nhanh không cần MySQL
    │       └── application-mysql.yml           # Profile mysql: kết nối MySQL 8 (docker-compose)
    └── test/java/vn/khuongviet/apartment/      # Unit test service (BillingService, ElectionService...)
```

**Quy ước đặt tên API:** `/api/{tài-nguyên-số-nhiều}`; endpoint riêng của cư dân dùng hậu tố `/my` (ví dụ `/api/invoices/my`).

---

## 3. `frontend/` — Angular

Một ứng dụng duy nhất, **lazy-load theo vai trò**: nhân viên/ban quản trị vào `/admin`, cư dân vào `/resident`. Như vậy web cư dân là bản dùng được trên máy tính khi không có điện thoại hay máy giả lập.

```
frontend/
├── angular.json
├── package.json
├── proxy.conf.json                  # Proxy /api, /ws, /uploads → localhost:8080 khi dev
└── src/
    ├── index.html
    ├── styles.scss                  # Design token: màu, khoảng cách, font
    ├── environments/
    │   ├── environment.ts
    │   └── environment.prod.ts
    └── app/
        ├── app.config.ts            # provideRouter, provideHttpClient(withInterceptors)
        ├── app.routes.ts            # /login, /admin/**, /resident/**
        │
        ├── core/                    # Singleton, không có giao diện
        │   ├── format.ts            # Định dạng tiền VND, ngày giờ, kỳ
        │   ├── auth/
        │   │   ├── auth.service.ts          # Đăng nhập thật qua /api/auth/login, lưu token, signal currentUser
        │   │   ├── auth.interceptor.ts      # Gắn Bearer token, bắt lỗi 401
        │   │   └── role.guard.ts            # Chặn route theo role
        │   ├── api/
        │   │   ├── api.service.ts           # Wrapper HttpClient gọi REST API
        │   │   ├── app-store.ts             # Store quản lý state toàn cục nối trực tiếp Backend API & STOMP
        │   │   └── models.ts                # Interface TypeScript khớp DTO backend
        │   └── realtime/
        │       └── stomp.service.ts         # Kết nối /ws, subscribe/publish
        │
        ├── shared/                  # Component, pipe dùng lại
        │   ├── components/          # data-table, modal, status-badge, empty-state, file-upload
        │   └── pipes/               # vnd (định dạng tiền), status-label
        │
        ├── layout/
        │   ├── admin-layout/        # Sidebar + topbar cho quản trị
        │   └── resident-layout/     # Thanh điều hướng cho cư dân
        │
        └── features/
            ├── auth/login/
            ├── admin/               # Mỗi thư mục là 1 màn hình (standalone component)
            │   ├── dashboard/
            │   ├── buildings/  apartments/  residents/  users/
            │   ├── fee-types/  meter-readings/  invoices/
            │   ├── requests/   announcements/
            │   ├── vehicles/   guests/  amenities/
            │   ├── chat/
            │   ├── declarations/  surveys/  elections/
            └── resident/
                ├── home/            # Tổng quan: hóa đơn chưa trả, thông báo mới
                ├── invoices/  requests/  announcements/  notifications/
                ├── vehicles/  guests/  bookings/
                ├── chat/            # Kênh tòa (chỉ đọc), nhóm tầng, nhắn ban quản lý
                ├── declaration/  surveys/  elections/
                └── profile/
```

---

## 4. `mobile/` — Flutter

Tổ chức theo **feature-first**, quản lý state tập trung bằng `AppStore` (`ChangeNotifier`) và `ValueNotifier`, kết nối trực tiếp Backend REST API & STOMP WebSocket.

```
mobile/
├── pubspec.yaml
├── analysis_options.yaml
├── android/  ios/  web/  windows/   # Các nền tảng Flutter hỗ trợ
└── lib/
    ├── main.dart                    # Khởi tạo AuthProvider, NotificationProvider, AppTheme
    ├── core/
    │   ├── config.dart              # API_BASE_URL (10.0.2.2:8080 cho Android emulator)
    │   ├── api_client.dart          # HTTP + JWT token + xử lý lỗi
    │   ├── app_store.dart           # Store gọi trực tiếp Backend API & đồng bộ state
    │   ├── stomp_client.dart        # stomp_dart_client (chat, thông báo, bầu cử realtime)
    │   ├── models.dart              # Model khớp DTO backend (fromJson)
    │   ├── format.dart              # Định dạng tiền VND, ngày giờ
    │   └── theme/                   # tokens.dart, app_theme.dart, app_icons.dart
    ├── providers/
    │   ├── auth_provider.dart
    │   └── notification_provider.dart   # Đếm chưa đọc, nhận realtime
    ├── widgets/                     # status_chip, empty_view, section_card, app_bottom_nav...
    └── features/
        ├── auth/login_screen.dart
        ├── home/home_screen.dart    # Bottom navigation: Trang chủ, Hóa đơn, Cộng đồng, Tiện ích, Tài khoản
        ├── invoices/                # Danh sách, chi tiết, thanh toán VietQR & hướng dẫn Tiền mặt
        ├── requests/                # Gửi phản ánh kèm ảnh (image_picker)
        ├── announcements/  notifications/
        ├── vehicles/  guests/  bookings/
        ├── chat/                    # Danh sách phòng + màn hình chat realtime
        ├── declaration/  surveys/  elections/
        └── profile/
```

---

## 5. `agents/` — Tài liệu thiết kế cho AI

```
agents/
├── skill_UI/
│   └── ui-design-prompt.md  # Prompt & quy chuẩn thiết kế giao diện Khuông Việt Residence
└── tasks/                   # Nơi lưu đầu việc/ghi chú triển khai
```

---

## 6. `docs/` — Tài liệu

```
docs/
├── CAU_TRUC_THU_MUC.md      # (file này)
├── USE_CASE_ERD.md          # Tác nhân, use case, sơ đồ ERD
├── design-tokens.json       # Bộ design token dùng chung cho Web & Mobile
└── images/                  # Ảnh chụp màn hình, sơ đồ xuất ra PNG
```
