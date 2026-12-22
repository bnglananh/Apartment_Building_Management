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
| `backend/` | REST API, WebSocket (STOMP), xác thực JWT, thanh toán VNPay, job định kỳ | `mvn spring-boot:run` (cổng 8080) |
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
    │   │   │   ├── PaymentService              # VNPay, xác nhận tiền mặt, thanh toán giả lập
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
    │   │       └── DataSeeder.java             # Dữ liệu mẫu: 2 tòa, căn hộ, tài khoản demo
    │   │
    │   └── resources/
    │       ├── application.yml                 # Cấu hình MySQL (mặc định)
    │       └── application-dev.yml             # Profile dev: H2 in-memory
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
        │   ├── auth/
        │   │   ├── auth.service.ts          # Đăng nhập, lưu token, signal currentUser
        │   │   ├── auth.interceptor.ts      # Gắn Bearer token, bắt lỗi 401
        │   │   └── role.guard.ts            # Chặn route theo role
        │   ├── api/
        │   │   ├── api.service.ts           # Wrapper HttpClient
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

Tổ chức theo **feature-first**, quản lý state bằng `provider`.

```
mobile/
├── pubspec.yaml
├── analysis_options.yaml
├── android/  ios/                   # Sinh bởi `flutter create`
└── lib/
    ├── main.dart                    # MultiProvider, MaterialApp, điều hướng theo trạng thái đăng nhập
    ├── core/
    │   ├── config.dart              # API_BASE_URL (10.0.2.2:8080 cho Android emulator)
    │   ├── api_client.dart          # HTTP + token + xử lý lỗi
    │   ├── stomp_client.dart        # stomp_dart_client
    │   ├── models.dart              # Model khớp DTO backend (fromJson)
    │   └── format.dart              # Định dạng tiền VND, ngày giờ
    ├── providers/
    │   ├── auth_provider.dart
    │   └── notification_provider.dart   # Đếm chưa đọc, nhận realtime
    ├── widgets/                     # status_chip, empty_view, section_card...
    └── features/
        ├── auth/login_screen.dart
        ├── home/home_screen.dart    # Bottom navigation: Trang chủ, Hóa đơn, Cộng đồng, Tiện ích, Tài khoản
        ├── invoices/                # Danh sách, chi tiết, thanh toán VNPay (mở trình duyệt)
        ├── requests/                # Gửi phản ánh kèm ảnh (image_picker)
        ├── announcements/  notifications/
        ├── vehicles/  guests/  bookings/
        ├── chat/                    # Danh sách phòng + màn hình chat realtime
        ├── declaration/  surveys/  elections/
        └── profile/
```

---

## 5. `agents/` — Hướng dẫn cho AI coding agent

**[Giả định]** Thư mục này chứa tài liệu để các AI agent (Claude Code, Copilot, Cursor...) hiểu dự án và viết code đúng quy ước khi được giao từng phần việc. Nếu bạn định dùng thư mục này cho mục đích khác, báo mình để chỉnh lại.

```
agents/
├── README.md                # Cách dùng: giao việc cho agent nào, đọc file nào trước
├── AGENTS.md                # Bối cảnh chung: mục tiêu dự án, stack, lệnh build/test, quy tắc bắt buộc
├── backend-agent.md         # Quy ước Spring: phân lớp, DTO record, @Transactional, đặt tên API, lỗi
├── frontend-agent.md        # Quy ước Angular: standalone, signals, cấu trúc feature, style
├── mobile-agent.md          # Quy ước Flutter: provider, model, gọi API, xử lý lỗi
├── review-agent.md          # Checklist review: bảo mật, phân quyền, khớp API contract giữa 3 client
└── tasks/                   # Mỗi file là 1 đầu việc giao cho agent
    ├── TEMPLATE.md          # Mẫu: mục tiêu, phạm vi, file liên quan, tiêu chí hoàn thành
    └── 001-...md
```

Trong `backend/`, `frontend/`, `mobile/` có thể đặt thêm một file `CLAUDE.md` ngắn trỏ về `agents/<phần>-agent.md` để agent tự đọc khi làm việc trong thư mục đó.

---

## 6. `docs/` — Tài liệu

```
docs/
├── NGHIEP_VU.md             # Đặc tả nghiệp vụ, vai trò, quy tắc tính phí, quy trình
├── CAU_TRUC_THU_MUC.md      # (file này)
├── USE_CASE_ERD.md          # Tác nhân, use case, sơ đồ ERD
├── API.md                   # (sẽ bổ sung) Bảng endpoint chi tiết + WebSocket topic
└── images/                  # Ảnh chụp màn hình, sơ đồ xuất ra PNG
```
