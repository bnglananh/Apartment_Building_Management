# Use Case & ERD — Hệ thống quản lý chung cư Khuông Việt

## 1. Tác nhân (Actor)

| Mã | Tác nhân | Mô tả | Kênh sử dụng |
|---|---|---|---|
| A1 | **Admin** (Ban quản lý) | Vận hành toàn bộ hệ thống | Web quản trị |
| A2 | **Kế toán** | Quản lý phí, chỉ số điện nước, hóa đơn, thu tiền | Web quản trị |
| A3 | **Kỹ thuật** | Nhận và xử lý phản ánh, sửa chữa | Web quản trị |
| A4 | **Bảo vệ** | Duyệt xe, check-in/out khách | Web quản trị |
| A5 | **Ban quản trị** (BOARD) | Cư dân được bầu: đăng thông báo, nhắn kênh chung, trả lời cư dân | Web quản trị + App |
| A6 | **Cư dân** | Thành viên hộ gia đình có tài khoản | App Flutter + Web cư dân |
| A7 | **Chủ hộ** | Cư dân là chủ hộ: được kê khai và bỏ phiếu thay căn hộ | App Flutter + Web cư dân |
| S1 | **VietQR / VNPay** | Chuẩn chuyển khoản VietQR & cổng thanh toán VNPay (hệ thống ngoài) | — |
| S2 | **Bộ lập lịch** (Scheduler) | Tác nhân thời gian: đánh dấu quá hạn, mở/đóng bầu cử | — |

Quan hệ kế thừa: **Chủ hộ** là một **Cư dân**; **Ban quản trị** cũng là **Cư dân**. Admin có mọi quyền của Kế toán, Kỹ thuật, Bảo vệ.

---

## 2. Sơ đồ use case tổng quát

```mermaid
flowchart LR
    Admin([Admin])
    KeToan([Kế toán])
    KyThuat([Kỹ thuật])
    BaoVe([Bảo vệ])
    BQT([Ban quản trị])
    CuDan([Cư dân])
    ChuHo([Chủ hộ])
    VNPay[[VietQR / VNPay]]
    Timer[[Scheduler]]

    subgraph SYS[Hệ thống quản lý chung cư Khuông Việt]
        UC01((Đăng nhập / đổi mật khẩu))
        UC02((Quản lý tòa, căn hộ))
        UC03((Quản lý nhân khẩu))
        UC04((Quản lý tài khoản & phân quyền))
        UC05((Cấu hình loại phí))
        UC06((Nhập chỉ số điện nước))
        UC07((Tạo hóa đơn kỳ))
        UC08((Xem hóa đơn))
        UC09((Thanh toán VietQR / online))
        UC10((Xác nhận thu tiền))
        UC11((Gửi phản ánh))
        UC12((Phân công & xử lý phản ánh))
        UC13((Đăng thông báo))
        UC14((Nhận thông báo realtime))
        UC15((Đăng ký / duyệt xe))
        UC16((Đăng ký khách / check-in))
        UC17((Đặt tiện ích))
        UC18((Chat kênh chung tòa))
        UC19((Chat nhóm tầng))
        UC20((Nhắn ban quản lý))
        UC21((Kê khai định kỳ))
        UC22((Duyệt kê khai))
        UC23((Tạo & trả lời khảo sát))
        UC24((Tổ chức bầu cử))
        UC25((Bỏ phiếu bầu BQT))
        UC26((Xem thống kê))
    end

    CuDan --- UC01 & UC08 & UC09 & UC11 & UC14 & UC15 & UC16 & UC17 & UC18 & UC19 & UC20 & UC23
    ChuHo -. kế thừa .-> CuDan
    ChuHo --- UC21 & UC25
    BQT -. kế thừa .-> CuDan
    BQT --- UC13 & UC18 & UC20 & UC23 & UC26
    Admin --- UC02 & UC03 & UC04 & UC12 & UC13 & UC22 & UC23 & UC24 & UC26
    KeToan --- UC05 & UC06 & UC07 & UC10
    KyThuat --- UC12
    BaoVe --- UC15 & UC16
    UC09 --- VNPay
    Timer --- UC07
    Timer --- UC24
```

> Ghi chú: Mermaid không có ký hiệu use case UML chuẩn, nên sơ đồ dùng hình tròn cho use case. Có thể vẽ lại bằng StarUML/draw.io dựa trên bảng ở mục 3.

---

## 3. Danh sách use case

| Mã | Use case | Tác nhân chính | Mô tả ngắn |
|---|---|---|---|
| UC01 | Đăng nhập / đổi mật khẩu / cập nhật hồ sơ | Tất cả | Đăng nhập bằng username + mật khẩu, nhận JWT |
| UC02 | Quản lý tòa nhà, căn hộ | Admin | Quản lý thông tin tòa nhà duy nhất (16 tầng × 14 căn = 224 căn), thêm/sửa/xóa căn hộ; lọc theo tầng, trạng thái |
| UC03 | Quản lý nhân khẩu | Admin | Thêm/sửa/xóa nhân khẩu, chỉ định chủ hộ (mỗi căn 1 chủ hộ) |
| UC04 | Quản lý tài khoản & phân quyền | Admin | Tạo tài khoản, gán role, gắn căn hộ/nhân khẩu, khóa, đặt lại mật khẩu |
| UC05 | Cấu hình loại phí | Kế toán | Phí quản lý theo m², điện bậc thang, nước, gửi xe, phí cố định |
| UC06 | Nhập chỉ số điện nước | Kế toán | Nhập theo kỳ, chỉ số cũ tự lấy từ kỳ trước |
| UC07 | Tạo hóa đơn kỳ | Kế toán | Sinh hóa đơn cho mọi căn đang ở; bấm lại không tạo trùng |
| UC08 | Xem hóa đơn | Cư dân | Xem danh sách, chi tiết từng khoản, trạng thái |
| UC09 | Thanh toán VietQR / online | Cư dân, VietQR / VNPay | Tạo mã QR VietQR (hoặc chuyển VNPay), xác nhận giao dịch, cập nhật hóa đơn |
| UC10 | Xác nhận thu tiền | Kế toán | Ghi nhận thanh toán tiền mặt hoặc xác nhận chuyển khoản VietQR |
| UC11 | Gửi phản ánh | Cư dân | Tiêu đề, mô tả, danh mục, ảnh; hủy khi còn mới; đánh giá sau khi xong |
| UC12 | Phân công & xử lý phản ánh | Admin, Kỹ thuật | Giao kỹ thuật viên, cập nhật trạng thái, ghi chú |
| UC13 | Đăng thông báo | Admin, BQT | Phạm vi: toàn chung cư / tòa / tầng / căn |
| UC14 | Nhận thông báo realtime | Cư dân | Nhận ngay qua WebSocket, đánh dấu đã đọc |
| UC15 | Đăng ký / duyệt xe | Cư dân, Bảo vệ | Cư dân đăng ký → bảo vệ duyệt và cấp số thẻ hoặc từ chối |
| UC16 | Đăng ký khách / check-in | Cư dân, Bảo vệ | Đăng ký trước, bảo vệ check-in/check-out |
| UC17 | Đặt tiện ích | Cư dân | Chọn tiện ích, ngày, giờ; hệ thống chặn trùng giờ |
| UC18 | Chat kênh chung tòa | BQT, Admin (gửi); Cư dân (đọc) | Kênh một chiều từ ban quản trị tới cư dân |
| UC19 | Chat nhóm tầng | Cư dân | Cư dân cùng tầng nhắn với nhau |
| UC20 | Nhắn ban quản lý | Cư dân, Admin, BQT | Cuộc trò chuyện riêng giữa 1 cư dân và ban quản lý |
| UC21 | Kê khai định kỳ | Chủ hộ | Sửa danh sách nhân khẩu trong đợt kê khai rồi nộp |
| UC22 | Duyệt kê khai | Admin | Duyệt (áp dụng vào dữ liệu) hoặc từ chối kèm lý do |
| UC23 | Tạo & trả lời khảo sát | Admin/BQT tạo; Cư dân trả lời | Câu hỏi 1 lựa chọn / nhiều lựa chọn / tự luận; xem thống kê |
| UC24 | Tổ chức bầu cử | Admin, Scheduler | Tạo cuộc bầu, thêm ứng viên, mở/đóng (tay hoặc tự động) |
| UC25 | Bỏ phiếu bầu BQT | Chủ hộ | Mỗi căn 1 phiếu, chọn tối đa N ứng viên, kết quả realtime |
| UC26 | Xem thống kê | Admin, BQT | Số căn, cư dân, doanh thu theo kỳ, công nợ, phản ánh tồn |

---

## 4. Đặc tả use case chính

### UC07 — Tạo hóa đơn kỳ
| Mục | Nội dung |
|---|---|
| Tác nhân | Kế toán |
| Tiền điều kiện | Đã cấu hình loại phí; đã nhập chỉ số điện nước của kỳ |
| Luồng chính | 1. Kế toán chọn kỳ `yyyy-MM`, bấm **Tạo hóa đơn**.<br>2. Hệ thống lấy các căn `OCCUPIED`.<br>3. Với mỗi căn chưa có hóa đơn kỳ đó: tính từng loại phí đang hoạt động (m² × đơn giá; điện theo bậc thang; nước theo m³; xe đã duyệt × đơn giá loại xe; phí cố định).<br>4. Lưu hóa đơn `UNPAID`, hạn = hôm nay + 10 ngày.<br>5. Gửi thông báo "Có hóa đơn mới" tới cư dân căn đó.<br>6. Trả về số hóa đơn đã tạo, đã bỏ qua và các cảnh báo. |
| Luồng phụ | 3a. Căn thiếu chỉ số điện/nước → bỏ khoản đó và thêm cảnh báo.<br>3b. Căn đã có hóa đơn kỳ này → bỏ qua (tính `skipped`). |
| Hậu điều kiện | Mỗi căn đang ở có đúng 1 hóa đơn cho kỳ |

### UC09 — Thanh toán hóa đơn (VietQR & Tiền mặt / VNPay)
| Mục | Nội dung |
|---|---|
| Tác nhân | Cư dân, Kế toán, VietQR / VNPay |
| Tiền điều kiện | Hóa đơn thuộc căn của cư dân, trạng thái `UNPAID` hoặc `OVERDUE` |
| Luồng chính (VietQR) | 1. Cư dân chọn **Thanh toán VietQR** trên Web hoặc Mobile.<br>2. Hệ thống gọi `POST /api/payments/vietqr/{invoiceId}`, tạo `Payment` (`PENDING`, mã `txnRef` duy nhất) và trả về URL ảnh mã QR VietQR cùng thông tin ngân hàng, số tài khoản, số tiền, nội dung chuyển khoản.<br>3. Cư dân mở app ngân hàng quét mã QR và chuyển khoản.<br>4. Cư dân bấm xác nhận đã chuyển khoản (`POST /api/payments/vietqr/{invoiceId}/confirm`) hoặc Kế toán đối soát xác nhận (`POST /api/payments/confirm/{invoiceId}` với `method = VIETQR`).<br>5. `Payment` → `SUCCESS`, hóa đơn → `PAID`, gửi thông báo cho cư dân. |
| Luồng phụ (Tiền mặt) | Cư dân xem hướng dẫn nộp tiền mặt tại văn phòng BQL → Kế toán thu tiền và xác nhận qua `POST /api/payments/confirm/{invoiceId}` (`method = CASH`). |
| Luồng phụ (VNPay) | Hệ thống ký HMAC-SHA512 trả URL VNPay, đối soát chữ ký và số tiền tại `/api/payments/vnpay-return`. |
| Ngoại lệ | Hóa đơn đã `PAID` → không tạo giao dịch mới. Chữ ký VNPay sai hoặc số tiền lệch → `FAILED`, không đổi hóa đơn. |

### UC11 + UC12 — Phản ánh & sửa chữa
```mermaid
stateDiagram-v2
    [*] --> NEW: Cư dân gửi
    NEW --> ASSIGNED: Admin giao kỹ thuật
    NEW --> CANCELLED: Cư dân hủy
    ASSIGNED --> IN_PROGRESS: Kỹ thuật bắt đầu
    IN_PROGRESS --> DONE: Kỹ thuật hoàn thành
    DONE --> [*]: Cư dân đánh giá 1–5 sao
```
Mỗi lần đổi trạng thái, hệ thống gửi thông báo realtime tới các tài khoản của căn hộ. Kỹ thuật viên chỉ thấy và cập nhật phản ánh được giao cho mình.

### UC18 / UC19 / UC20 — Chat
| Mục | Nội dung |
|---|---|
| Tiền điều kiện | Đã đăng nhập, WebSocket đã CONNECT với JWT |
| Luồng chính | 1. Người dùng mở danh sách phòng; hệ thống trả các phòng được phép (kênh tòa của mình, nhóm tầng của mình, phòng hỗ trợ).<br>2. Mở phòng: tải 50 tin gần nhất, SUBSCRIBE `/topic/rooms/{id}`.<br>3. Gửi tin tới `/app/chat/{id}`; hệ thống kiểm tra quyền gửi, lưu và broadcast. |
| Quy tắc | Kênh tòa: chỉ ADMIN/BOARD gửi. Nhóm tầng: cư dân cùng tòa + tầng. Phòng hỗ trợ: cư dân chủ phòng + ADMIN/BOARD. Quyền tính theo căn hộ hiện tại của user. |
| Ngoại lệ | SUBSCRIBE phòng không có quyền → bị từ chối. Cư dân gửi vào kênh tòa → lỗi 403. |

### UC21 + UC22 — Kê khai định kỳ
| Mục | Nội dung |
|---|---|
| Tác nhân | Chủ hộ, Admin |
| Tiền điều kiện | Có đợt kê khai đang mở (hôm nay nằm trong `startDate`–`endDate`) |
| Luồng chính | 1. Chủ hộ mở đợt kê khai, form điền sẵn nhân khẩu hiện tại.<br>2. Sửa, thêm hoặc xóa nhân khẩu, nhập số liên hệ, nộp → `SUBMITTED`.<br>3. Admin xem bản so sánh **hiện tại ↔ kê khai**.<br>4. Admin duyệt → `APPROVED`: cập nhật nhân khẩu có `id`, thêm người mới, xóa người không còn trong danh sách.<br>5. Gửi thông báo kết quả cho chủ hộ. |
| Luồng phụ | 4a. Admin từ chối kèm lý do → `REJECTED`; chủ hộ sửa và nộp lại khi đợt còn mở. |

### UC23 — Khảo sát
| Mục | Nội dung |
|---|---|
| Luồng chính | 1. Admin/BQT tạo khảo sát: tiêu đề, thời gian, ẩn danh hay không, danh sách câu hỏi.<br>2. Hệ thống thông báo tới toàn bộ cư dân.<br>3. Cư dân trả lời trong thời gian mở (mỗi tài khoản 1 lần, câu bắt buộc phải trả lời).<br>4. Admin/BQT xem thống kê: số lượt theo lựa chọn, danh sách câu trả lời tự luận. |

### UC24 + UC25 — Bầu ban quản trị (realtime, giới hạn thời gian)
| Mục | Nội dung |
|---|---|
| Tác nhân | Admin, Chủ hộ, Scheduler |
| Tiền điều kiện | Cuộc bầu cử có ít nhất `seats` ứng viên |
| Luồng chính | 1. Admin tạo cuộc bầu cử (`DRAFT`), thêm ứng viên là cư dân có tài khoản.<br>2. Tới `startAt`, Scheduler chuyển sang `OPEN` và thông báo cho cư dân (Admin cũng có thể mở tay).<br>3. Chủ hộ chọn 1..`seats` ứng viên và gửi phiếu.<br>4. Hệ thống kiểm tra: đang `OPEN`, đúng chủ hộ, căn chưa bỏ phiếu, ứng viên thuộc cuộc bầu.<br>5. Lưu `Ballot`, broadcast kết quả mới tới `/topic/elections/{id}`, mọi màn hình cập nhật biểu đồ ngay.<br>6. Tới `endAt`, Scheduler chuyển `CLOSED`, chọn `seats` người nhiều phiếu nhất, gỡ role BOARD của ban cũ, gán BOARD cho ban mới, thông báo kết quả. |
| Ngoại lệ | Căn đã bỏ phiếu → 409. Chọn quá số ghế → 400. Không phải chủ hộ → 403. Ngoài thời gian → 400. |

```mermaid
sequenceDiagram
    participant CH as Chủ hộ (App/Web)
    participant API as Backend
    participant DB as MySQL
    participant WS as STOMP Broker
    participant All as Mọi client đang xem
    CH->>API: POST /api/elections/{id}/vote {candidateIds}
    API->>DB: Kiểm tra OPEN, chủ hộ, chưa có Ballot của căn
    API->>DB: INSERT ballots + ballot_choices
    API->>DB: Đếm phiếu theo ứng viên
    API-->>WS: /topic/elections/{id} {totalBallots, votes}
    WS-->>All: Cập nhật biểu đồ
    API-->>CH: 200 ElectionDto (voted = true)
```

---

## 5. ERD

### 5.1 Sơ đồ quan hệ

```mermaid
erDiagram
    BUILDINGS ||--o{ APARTMENTS : "có"
    APARTMENTS ||--o{ RESIDENTS : "gồm"
    APARTMENTS |o--o{ USERS : "cư dân thuộc"
    RESIDENTS |o--o| USERS : "có tài khoản"
    USERS ||--o{ USER_ROLES : "có"

    FEE_TYPES }o..o{ INVOICE_ITEMS : "tạo dòng phí (không FK)"
    APARTMENTS ||--o{ METER_READINGS : "chỉ số"
    APARTMENTS ||--o{ INVOICES : "nhận"
    INVOICES ||--|{ INVOICE_ITEMS : "gồm"
    INVOICES ||--o{ PAYMENTS : "thanh toán"
    USERS |o--o{ PAYMENTS : "xác nhận"

    APARTMENTS ||--o{ MAINTENANCE_REQUESTS : "phản ánh"
    USERS ||--o{ MAINTENANCE_REQUESTS : "tạo"
    USERS |o--o{ MAINTENANCE_REQUESTS : "được giao"
    MAINTENANCE_REQUESTS ||--o{ REQUEST_IMAGES : "ảnh"

    USERS ||--o{ ANNOUNCEMENTS : "đăng"
    BUILDINGS |o--o{ ANNOUNCEMENTS : "phạm vi tòa/tầng"
    APARTMENTS |o--o{ ANNOUNCEMENTS : "phạm vi căn"
    USERS ||--o{ USER_NOTIFICATIONS : "nhận"

    APARTMENTS ||--o{ VEHICLES : "đăng ký"
    APARTMENTS ||--o{ GUESTS : "có khách"
    USERS |o--o{ GUESTS : "đăng ký"
    AMENITIES ||--o{ AMENITY_BOOKINGS : "được đặt"
    APARTMENTS ||--o{ AMENITY_BOOKINGS : "đặt"
    USERS ||--o{ AMENITY_BOOKINGS : "người đặt"

    BUILDINGS |o--o{ CHAT_ROOMS : "kênh tòa/tầng"
    USERS |o--o| CHAT_ROOMS : "phòng hỗ trợ"
    CHAT_ROOMS ||--o{ CHAT_MESSAGES : "chứa"
    USERS ||--o{ CHAT_MESSAGES : "gửi"

    DECLARATION_CAMPAIGNS ||--o{ DECLARATION_SUBMISSIONS : "nhận"
    APARTMENTS ||--o{ DECLARATION_SUBMISSIONS : "nộp"
    USERS ||--o{ DECLARATION_SUBMISSIONS : "người nộp/duyệt"

    USERS |o--o{ SURVEYS : "tạo"
    SURVEYS ||--|{ SURVEY_QUESTIONS : "gồm"
    SURVEY_QUESTIONS ||--o{ SURVEY_OPTIONS : "lựa chọn"
    SURVEYS ||--o{ SURVEY_RESPONSES : "nhận"
    USERS ||--o{ SURVEY_RESPONSES : "trả lời"
    SURVEY_RESPONSES ||--|{ SURVEY_ANSWERS : "gồm"
    SURVEY_QUESTIONS ||--o{ SURVEY_ANSWERS : "cho câu"
    SURVEY_OPTIONS |o--o{ SURVEY_ANSWERS : "đã chọn"

    ELECTIONS ||--|{ ELECTION_CANDIDATES : "có"
    USERS ||--o{ ELECTION_CANDIDATES : "ứng cử"
    ELECTIONS ||--o{ BALLOTS : "nhận"
    APARTMENTS ||--o{ BALLOTS : "1 phiếu / căn"
    USERS ||--o{ BALLOTS : "người bỏ"
    BALLOTS ||--|{ BALLOT_CHOICES : "chọn"
    ELECTION_CANDIDATES ||--o{ BALLOT_CHOICES : "được chọn"
```

### 5.2 Chi tiết thuộc tính

Mọi bảng (trừ bảng nối) đều có `id BIGINT PK AUTO_INCREMENT`, `created_at DATETIME`, `updated_at DATETIME`; các cột này không lặp lại bên dưới.

```mermaid
erDiagram
    BUILDINGS {
        varchar code UK "KV"
        varchar name
        int total_floors "16"
        varchar address
    }
    APARTMENTS {
        varchar code UK "05.03"
        bigint building_id FK
        int floor_number "1..16"
        decimal area "m2"
        int bedrooms
        varchar status "EMPTY | OCCUPIED"
    }
    RESIDENTS {
        bigint apartment_id FK
        varchar full_name
        date date_of_birth
        varchar gender
        varchar id_number "CCCD"
        varchar phone
        varchar email
        varchar relation
        boolean household_head
        date move_in_date
    }
    USERS {
        varchar username UK
        varchar password_hash "BCrypt"
        varchar full_name
        varchar phone
        varchar email
        varchar avatar_url
        bigint apartment_id FK "null với nhân viên"
        bigint resident_id FK "UK, null được"
        boolean enabled
    }
    USER_ROLES {
        bigint user_id FK
        varchar role_name "ADMIN|ACCOUNTANT|TECHNICIAN|SECURITY|BOARD|RESIDENT"
    }
    FEE_TYPES {
        varchar code UK
        varchar name
        varchar calc_method "FIXED|PER_M2|ELECTRIC_TIERED|METERED|PER_VEHICLE"
        decimal unit_price
        varchar unit
        varchar tiers "50:1984,50:2050,..."
        varchar vehicle_type
        boolean active
    }
    METER_READINGS {
        bigint apartment_id FK
        varchar billing_period "yyyy-MM"
        varchar meter_type "ELECTRIC | WATER"
        int old_index
        int new_index
    }
    INVOICES {
        bigint apartment_id FK
        varchar billing_period
        decimal total_amount
        varchar status "UNPAID|PAID|OVERDUE|CANCELLED"
        date due_date
        datetime paid_at
        varchar payment_method
    }
    INVOICE_ITEMS {
        bigint invoice_id FK
        varchar fee_name
        varchar description
        decimal quantity
        decimal unit_price
        decimal amount
    }
    PAYMENTS {
        bigint invoice_id FK
        decimal amount
        varchar method "VIETQR|CASH|VNPAY|BANK_TRANSFER|MOCK"
        varchar status "PENDING|SUCCESS|FAILED"
        varchar txn_ref UK
        varchar bank_code
        varchar response_code
        bigint confirmed_by_id FK
    }
    MAINTENANCE_REQUESTS {
        bigint apartment_id FK
        bigint created_by_id FK
        varchar title
        text description
        varchar category
        varchar status "NEW|ASSIGNED|IN_PROGRESS|DONE|CANCELLED"
        bigint assignee_id FK
        text staff_note
        int rating "1-5"
        varchar feedback
        datetime completed_at
    }
    REQUEST_IMAGES {
        bigint request_id FK
        varchar url
    }
    ANNOUNCEMENTS {
        varchar title
        text content
        varchar scope "ALL|BUILDING|FLOOR|APARTMENT"
        bigint building_id FK
        int floor_number
        bigint apartment_id FK
        bigint created_by_id FK
        boolean pinned
    }
    USER_NOTIFICATIONS {
        bigint user_id FK
        varchar title
        text body
        varchar notif_type
        bigint ref_id
        boolean is_read
    }
    VEHICLES {
        bigint apartment_id FK
        varchar vehicle_type "MOTORBIKE|CAR|BICYCLE|ELECTRIC_BIKE"
        varchar plate_number
        varchar brand
        varchar color
        varchar owner_name
        varchar card_number
        varchar status "PENDING|APPROVED|REJECTED"
        varchar reject_reason
    }
    GUESTS {
        bigint apartment_id FK
        bigint registered_by_id FK
        varchar full_name
        varchar id_number
        varchar phone
        varchar plate_number
        date visit_date
        varchar note
        varchar status "REGISTERED|CHECKED_IN|CHECKED_OUT|CANCELLED"
        datetime check_in_at
        datetime check_out_at
    }
    AMENITIES {
        varchar name
        text description
        varchar location
        varchar image_url
        time open_time
        time close_time
        int max_hours_per_booking
        decimal price_per_hour
        boolean active
    }
    AMENITY_BOOKINGS {
        bigint amenity_id FK
        bigint apartment_id FK
        bigint user_id FK
        date booking_date
        time start_time
        time end_time
        varchar status "CONFIRMED|CANCELLED"
        varchar note
    }
    CHAT_ROOMS {
        varchar room_type "BUILDING|FLOOR|SUPPORT"
        varchar name
        bigint building_id FK
        int floor_number
        bigint support_user_id FK
        datetime last_message_at
    }
    CHAT_MESSAGES {
        bigint room_id FK
        bigint sender_id FK
        text content
    }
    DECLARATION_CAMPAIGNS {
        varchar title
        text description
        date start_date
        date end_date
    }
    DECLARATION_SUBMISSIONS {
        bigint campaign_id FK
        bigint apartment_id FK
        bigint submitted_by_id FK
        longtext payload "JSON danh sách nhân khẩu"
        varchar contact_phone
        varchar note
        varchar status "SUBMITTED|APPROVED|REJECTED"
        varchar review_note
        bigint reviewed_by_id FK
        datetime reviewed_at
    }
    SURVEYS {
        varchar title
        text description
        datetime start_at
        datetime end_at
        boolean anonymous
        bigint created_by_id FK
    }
    SURVEY_QUESTIONS {
        bigint survey_id FK
        text content
        varchar question_type "SINGLE|MULTIPLE|TEXT"
        boolean required
        int order_index
    }
    SURVEY_OPTIONS {
        bigint question_id FK
        varchar content
        int order_index
    }
    SURVEY_RESPONSES {
        bigint survey_id FK
        bigint user_id FK
    }
    SURVEY_ANSWERS {
        bigint response_id FK
        bigint question_id FK
        bigint option_id FK "null với câu TEXT"
        text text_answer
    }
    ELECTIONS {
        varchar title
        text description
        datetime start_at
        datetime end_at
        int seats
        varchar status "DRAFT|OPEN|CLOSED"
    }
    ELECTION_CANDIDATES {
        bigint election_id FK
        bigint user_id FK
        text bio
        varchar photo_url
        boolean elected
    }
    BALLOTS {
        bigint election_id FK
        bigint apartment_id FK
        bigint voter_id FK
    }
    BALLOT_CHOICES {
        bigint ballot_id FK
        bigint candidate_id FK
    }
```

### 5.3 Ràng buộc quan trọng

| Bảng | Ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|
| `apartments` | `UNIQUE(code)` | Mã căn không trùng |
| `users` | `UNIQUE(username)`, `UNIQUE(resident_id)` | Mỗi nhân khẩu tối đa 1 tài khoản |
| `meter_readings` | `UNIQUE(apartment_id, billing_period, meter_type)` | Mỗi căn 1 chỉ số / loại / kỳ |
| `invoices` | `UNIQUE(apartment_id, billing_period)` | Không tạo trùng hóa đơn khi bấm lại |
| `payments` | `UNIQUE(txn_ref)` | Đối soát VNPay, chống xử lý lặp |
| `declaration_submissions` | `UNIQUE(campaign_id, apartment_id)` | Mỗi căn 1 bản kê khai / đợt (nộp lại thì ghi đè) |
| `survey_responses` | `UNIQUE(survey_id, user_id)` | Mỗi tài khoản trả lời 1 lần |
| `election_candidates` | `UNIQUE(election_id, user_id)` | Không thêm trùng ứng viên |
| `ballots` | `UNIQUE(election_id, apartment_id)` | **Mỗi căn hộ 1 phiếu** (chặn cả khi gửi đồng thời) |
| `amenity_bookings` | Kiểm tra ở service: không có booking `CONFIRMED` nào giao khoảng `[start, end)` | Chặn trùng giờ |
| `residents` | Kiểm tra ở service: mỗi căn tối đa 1 `household_head = true` | Mỗi căn 1 chủ hộ |

### 5.4 Ghi chú thiết kế
- **Quyền chat tính động:** không có bảng thành viên phòng. Quyền vào phòng suy ra từ `users.apartment_id` → tòa, tầng, nên khi cư dân chuyển căn thì quyền tự thay đổi theo.
- **Kê khai lưu JSON (`payload`):** giữ nguyên bản cư dân nộp để admin so sánh với dữ liệu hiện tại; chỉ khi duyệt mới ghi vào `residents`.
- **`invoice_items` không có FK tới `fee_types`:** lưu bản chụp tên phí, đơn giá tại thời điểm lập hóa đơn để đổi giá sau này không làm sai hóa đơn cũ.
- **Role là bảng phụ `user_roles`:** một người có thể vừa là cư dân vừa thuộc ban quản trị.
