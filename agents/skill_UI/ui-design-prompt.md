# Prompt thiết kế giao diện — Khuông Việt Residence

> Copy toàn bộ phần bên dưới đường kẻ và dán cho công cụ AI (Claude, v0, Stitch, Figma AI…) hoặc gửi cho designer.
> Khi giao từng màn hình, thêm vào cuối prompt: *"Hãy thiết kế màn hình: …"*.

---

## VAI TRÒ
Bạn là senior product designer, chuyên giao diện cho bất động sản cao cấp và hệ thống quản trị doanh nghiệp. Hãy thiết kế hệ giao diện cho **Khuông Việt Residence**, hệ thống quản lý chung cư gồm:
- **Web quản trị**: Angular + **ng-zorro-antd**, cho ban quản lý, kế toán, kỹ thuật, bảo vệ, ban quản trị.
- **Web cư dân**: cùng ứng dụng Angular, giao diện cho cư dân khi dùng máy tính.
- **App cư dân**: Flutter (Android/iOS).

Ba giao diện phải **cùng một ngôn ngữ thiết kế**: cùng màu, chữ, bo góc, icon, cách hiển thị trạng thái và chuyển động. Người dùng chuyển từ app sang web phải thấy như đang dùng cùng một sản phẩm.

## TINH THẦN THIẾT KẾ
- **Sang trọng, điềm tĩnh, đáng tin cậy**, như sảnh lễ tân của một khách sạn boutique hay sổ tay da cao cấp. Không phô trương.
- **Chuyên nghiệp**: dữ liệu (hóa đơn, công nợ, danh sách căn hộ) phải dễ đọc, dễ so sánh, căn thẳng hàng.
- **Nịnh mắt**: nền ấm, tương phản dịu nhưng vẫn đạt chuẩn đọc. Nhiều khoảng thở, ít đường viền.
- **Chất liệu phẳng**: dùng màu đặc, đường kẻ mảnh 1px và đổ bóng rất nhẹ để tạo tầng lớp.

## TUYỆT ĐỐI TRÁNH (không để giao diện trông "do AI làm")
- ❌ **Không gradient** dưới mọi hình thức: nền, nút, chữ, viền, biểu đồ, skeleton shimmer.
- ❌ Không glassmorphism, không blur nền, không neon, không hiệu ứng phát sáng.
- ❌ Không dùng tím, xanh dương điện tử, hồng. Không dùng màu bão hòa cao.
- ❌ Không dùng emoji thay icon. Không đặt icon trong ô tròn màu ở mọi chỗ.
- ❌ Không bo góc quá tròn (pill ở mọi nơi), không card nổi bóng đậm.
- ❌ Không có hình minh họa blob 3D, nhân vật hoạt hình chung chung, hình trang trí trôi nổi.
- ❌ Không viết chữ hoa toàn bộ cho đoạn dài. Không câu chào sáo rỗng ("Chào mừng trở lại! 👋").
- ❌ Không dùng bố cục "hero section" kiểu landing page cho trang quản trị.
- ✅ Thay vào đó: lưới rõ ràng, typography có thứ bậc, màu nhấn dùng tiết kiệm, chi tiết nhỏ chỉn chu (đường kẻ vàng mảnh, số liệu tabular, khoảng cách đều).

## BẢNG MÀU (6 tông chính + màu trạng thái)

| Token | Tên | HEX | Dùng cho |
|---|---|---|---|
| `espresso` | Nâu cà phê đậm | `#3B2A20` | Chữ chính, sidebar web, nút chính, thanh điều hướng app |
| `walnut` | Nâu óc chó | `#6B4F3A` | Chữ phụ đậm, icon, hover của nút chính, tiêu đề nhóm |
| `gold` | Vàng cổ (antique gold) | `#B8924A` | **Màu nhấn**: mục menu đang chọn, viền focus, đường kẻ trang trí, biểu đồ chính, huy hiệu |
| `gold-light` | Vàng sáng | `#F4D99B` | Chữ/icon vàng trên nền espresso: logo, tiêu đề thương hiệu, mục menu đang chọn (10.9:1) |
| `gold-surface` | Nền vàng kem | `#EAD29F` | Nền badge/chip màu vàng có chữ tối bên trên |
| `gold-border` | Viền vàng | `#C9A65E` | Viền badge/chip màu vàng |
| `on-gold` | Chữ trên nền vàng | `#2A1C14` | Chữ/icon đặt trên `gold-surface` hoặc `gold-light` (10.6:1) |
| `gold-deep` | Vàng đồng đậm | `#7C5E26` | Link và chữ màu vàng trên nền sáng (đạt tương phản AA) |
| `sand` | Be cát | `#E8DCC8` | Viền, đường phân cách, nền tag, ô nhập khi disabled |
| `ivory` | Trắng ngà | `#FAF7F2` | Nền tổng của trang |
| `linen` | Be rất nhạt | `#F3ECE1` | Nền vùng phụ, header bảng, hover dòng, nền khung chat |
| `white` | Trắng | `#FFFFFF` | Bề mặt card, modal, drawer |
| `sage` | Xanh ô liu xám | `#5F6F52` | **Màu bổ trợ đề xuất**: cân bằng tông nâu–vàng; dùng cho trạng thái thành công và biểu đồ phụ |

**Màu trạng thái** (đã làm trầm để hợp tông ấm):

| Trạng thái | Chữ / icon | Nền nhạt | Ví dụ |
|---|---|---|---|
| Thành công | `#5F6F52` | `#E9EDE3` | Đã thanh toán, Đã duyệt, Hoàn thành |
| Cảnh báo | `#8A5A14` | `#F6EAD3` | Chờ duyệt, Sắp đến hạn |
| Lỗi / quá hạn | `#9C3D30` | `#F4E1DC` | Quá hạn, Từ chối |
| Thông tin | `#4E5D6A` | `#E5E9EC` | Mới, Đang xử lý |
| Trung tính | `#6C5C4E` | `#EFE8DD` | Đã hủy, Nháp |

Quy tắc màu:
- Tỷ lệ diện tích khoảng **70% ivory/white, 20% nâu (chữ, sidebar), dưới 10% gold**. Gold là gia vị, không phải nền.
- Không đặt chữ trắng trên nền gold vì tương phản kém. Nút chính dùng **nền espresso, chữ ivory**. Nút phụ dùng nền trắng, viền `sand`, chữ espresso. Gold chỉ là nền cho huy hiệu nhỏ, và khi đó chữ trên huy hiệu là espresso.
- Chữ thân bài đạt tương phản WCAG AA (≥ 4.5:1) trên nền ivory.
- Bảng màu biểu đồ theo thứ tự: gold `#B8924A`, walnut `#6B4F3A`, sage `#5F6F52`, `#C9B48A`, `#8C7B6B`. Tô màu đặc, không gradient vùng.

## TYPOGRAPHY
- **Tiêu đề lớn (display):** `Playfair Display` (serif, hỗ trợ tiếng Việt), chỉ dùng cho tiêu đề trang, tên tòa nhà, số liệu KPI lớn, màn hình đăng nhập.
- **Giao diện và nội dung:** `Be Vietnam Pro`, font thiết kế riêng cho tiếng Việt nên dấu hiển thị đẹp.
- **Số tiền, chỉ số, mã căn hộ:** `Be Vietnam Pro` với `font-feature-settings: "tnum"` (số đều độ rộng, thẳng cột).

| Cấp | Font | Cỡ / dòng (web) | Cỡ (mobile) | Độ đậm |
|---|---|---|---|---|
| Display | Playfair Display | 32 / 40 | 28 | 600 |
| H1 tiêu đề trang | Playfair Display | 24 / 32 | 22 | 600 |
| H2 tiêu đề card | Be Vietnam Pro | 18 / 26 | 17 | 600 |
| H3 nhóm | Be Vietnam Pro | 15 / 22 | 15 | 600 |
| Body | Be Vietnam Pro | 14 / 22 | 15 | 400 |
| Caption, nhãn | Be Vietnam Pro | 12 / 18 | 12 | 500, letter-spacing 0.02em |
| Overline (nhãn nhóm nhỏ) | Be Vietnam Pro | 11 | 11 | 600, chữ hoa, letter-spacing 0.08em, màu walnut |

## HÌNH KHỐI, KHOẢNG CÁCH, ĐỔ BÓNG
- **Lưới khoảng cách 4px**: 4, 8, 12, 16, 24, 32, 48. Padding card 24 (web) / 16 (mobile).
- **Bo góc**: 6px cho input, nút, tag; 10px cho card, modal; 14px cho bottom sheet trên mobile. Không dùng bo tròn hoàn toàn, trừ avatar và chấm trạng thái.
- **Viền**: 1px `#E8DCC8`. Ưu tiên phân tách bằng khoảng trắng và nền `linen` thay vì kẻ viền khắp nơi.
- **Đổ bóng** (chỉ 2 mức, màu bóng ngả nâu):
  - `shadow-1`: `0 1px 2px rgba(59,42,32,0.06), 0 1px 1px rgba(59,42,32,0.04)` cho card.
  - `shadow-2`: `0 8px 24px rgba(59,42,32,0.10)` cho dropdown, modal, card khi hover.
- **Chi tiết sang trọng**: đường kẻ gold 2px × 24px dưới tiêu đề trang; vạch gold 3px bên trái mục menu đang chọn; số KPI dùng serif.
- **Icon**: bộ outline nét 1.5px, đồng nhất giữa web và app (gợi ý **Lucide** hoặc **Phosphor Light**). Trên web có thể dùng icon outline của ng-zorro nhưng cần đồng bộ độ nét. Màu icon mặc định là walnut.

## CHUYỂN ĐỘNG (mượt, tinh tế, có mục đích)
| Token | Thời lượng | Easing | Dùng cho |
|---|---|---|---|
| `fast` | 150ms | `cubic-bezier(0.2, 0, 0, 1)` | Hover, đổi màu nút, checkbox, toggle |
| `base` | 220ms | `cubic-bezier(0.2, 0, 0, 1)` | Dropdown, tooltip, tab, mở rộng/thu gọn |
| `slow` | 320ms | `cubic-bezier(0.2, 0, 0, 1)` | Chuyển trang, modal, drawer, bottom sheet |
| `exit` | 160ms | `cubic-bezier(0.4, 0, 1, 1)` | Phần tử biến mất (luôn nhanh hơn lúc xuất hiện) |

Các hiệu ứng cụ thể:
- **Chuyển trang**: mờ dần và trượt lên 8px (`opacity 0→1`, `translateY 8px→0`), 320ms.
- **Danh sách và card**: xuất hiện lần lượt (stagger) cách nhau 40ms, tối đa 8 phần tử đầu; các phần tử sau hiện cùng lúc.
- **Card khi hover (web)**: nâng 2px, chuyển từ `shadow-1` sang `shadow-2`, 220ms. Không phóng to.
- **Nút khi nhấn**: `scale(0.98)` trong 100ms. Mobile dùng ripple màu `rgba(184,146,74,0.12)`.
- **Số KPI**: đếm tăng dần từ 0 trong 600ms khi vào dashboard.
- **Biểu đồ**: cột mọc lên và đường vẽ dần, 500ms. **Kết quả bầu cử realtime**: thanh phiếu co giãn mượt 400ms khi có phiếu mới, số phiếu nhảy với hiệu ứng lật số nhẹ.
- **Tin nhắn chat mới**: trượt lên 6px kèm mờ dần, 200ms. Chỉ báo "đang có tin mới" là chấm gold nhịp nhẹ.
- **Thông báo realtime**: chuông lắc nhẹ 1 lần (±8°, 400ms); toast trượt vào từ góc phải (web) hoặc từ trên xuống (mobile).
- **Skeleton loading**: khối màu `linen` nhấp nháy độ mờ 0.6↔1, chu kỳ 1.2s. **Không dùng shimmer gradient.**
- **Trạng thái rỗng**: icon nét mảnh màu `sand` cỡ 48px, một câu mô tả ngắn và một nút hành động. Không dùng hình minh họa hoạt hình.
- Tôn trọng `prefers-reduced-motion` (web) và `MediaQuery.disableAnimations` (Flutter): khi bật thì tắt hết chuyển động trượt, chỉ giữ mờ dần.

## WEB QUẢN TRỊ (Angular + ng-zorro-antd)
**Bố cục**
- `nz-layout` với sidebar `nz-sider` rộng 248px (thu gọn còn 72px), **nền espresso**. Chữ menu `#E6DAC7`; mục đang chọn có chữ ivory, nền `rgba(184,146,74,0.14)` và vạch gold 3px bên trái. Logo chữ "KHUÔNG VIỆT" dùng serif, màu gold-light `#F4D99B`, letter-spacing rộng.
- Header trắng cao 64px, viền dưới 1px `sand`, chứa breadcrumb, ô tìm kiếm, chuông thông báo kèm badge, avatar và vai trò.
- Nội dung nằm trên nền ivory, rộng tối đa 1440px, padding 32px.

**Nhóm menu**: Tổng quan · Căn hộ & Cư dân (Tòa nhà, Căn hộ, Nhân khẩu, Tài khoản) · Tài chính (Loại phí, Chỉ số điện nước, Hóa đơn) · Vận hành (Phản ánh, Xe, Khách, Tiện ích) · Cộng đồng (Thông báo, Chat, Kê khai, Khảo sát, Bầu cử).

**Tùy biến ng-zorro** (override biến Less trong `theme.less`, đồng thời khai báo CSS variables để dùng chung):
```less
@primary-color: #3B2A20;          // nút chính, checkbox, switch
@link-color: #7C5E26;
@success-color: #5F6F52;
@warning-color: #8A5A14;
@error-color: #9C3D30;
@info-color: #4E5D6A;
@body-background: #FAF7F2;
@component-background: #FFFFFF;
@layout-body-background: #FAF7F2;
@layout-header-background: #FFFFFF;
@layout-sider-background: #3B2A20;
@menu-dark-bg: #3B2A20;
@menu-dark-inline-submenu-bg: #33241B;
@menu-dark-item-active-bg: rgba(184, 146, 74, 0.14);
@heading-color: #3B2A20;
@text-color: #3B2A20;
@text-color-secondary: #6C5C4E;
@border-color-base: #E8DCC8;
@border-color-split: #EFE6D8;
@border-radius-base: 6px;
@font-family: 'Be Vietnam Pro', system-ui, sans-serif;
@font-size-base: 14px;
@table-header-bg: #F3ECE1;
@table-row-hover-bg: #FAF5EC;
@card-radius: 10px;
@btn-height-base: 38px;
@input-height-base: 38px;
@outline-color: #B8924A;           // viền focus màu gold
```

**Component**
- **Bảng (`nz-table`)**: header nền `linen`, chữ overline walnut; dòng cao 56px; không kẻ dọc; số tiền căn phải với số tabular; cột thao tác dùng icon button chỉ hiện khi hover dòng.
- **Tag trạng thái (`nz-tag`)**: nền nhạt và chữ đậm theo bảng màu trạng thái, bo 6px, có chấm tròn 6px phía trước.
- **Card KPI**: nhãn overline, số lớn serif, dòng so sánh kỳ trước (▲/▼ màu sage/đỏ gạch), bên phải có sparkline mảnh màu gold.
- **Form**: nhãn đặt trên ô nhập; trường bắt buộc đánh dấu chấm gold thay vì dấu * đỏ; form dài thì chia nhóm với tiêu đề H3.
- **Modal / Drawer**: dùng drawer từ phải cho form chi tiết như căn hộ, phản ánh, hóa đơn; modal chỉ dùng để xác nhận.

## APP CƯ DÂN (Flutter) — đồng bộ với web
- **Material 3** với `ColorScheme` tùy biến hoàn toàn:
  - `primary`: espresso, `onPrimary`: ivory
  - `secondary`: gold, `onSecondary`: espresso
  - `tertiary`: sage
  - `surface`: white, `onSurface`: espresso
  - `surfaceContainerLow`: linen
  - `outline`: sand
  - `error`: `#9C3D30`
- Tắt `surfaceTint` để Material 3 không phủ thêm tông màu lên bề mặt.
- Font qua `google_fonts` hoặc nhúng file: Playfair Display và Be Vietnam Pro, cùng thang cỡ chữ với web.
- **Thanh điều hướng dưới** 5 mục: Trang chủ · Hóa đơn · Cộng đồng · Tiện ích · Tài khoản. Nền trắng, viền trên 1px sand. Mục đang chọn có icon và chữ espresso, chỉ báo là **vạch gold 24×3px phía trên icon**, không dùng pill nền.
- **Trang chủ**:
  - Header nền espresso cao khoảng 180px: lời chào ngắn ("Chào buổi sáng, anh Minh"), mã căn hộ dạng serif gold-light ("05.03 · Chung cư Khuông Việt").
  - Card hóa đơn kỳ này nằm đè lên mép dưới header, hiện tổng tiền lớn, hạn thanh toán và nút "Thanh toán".
  - Lưới 8 lối tắt dạng icon nét mảnh: Phản ánh, Xe, Khách, Đặt tiện ích, Kê khai, Khảo sát, Bầu cử, Nhắn BQL.
  - Phần cuối: danh sách thông báo mới.
- **Chat**: bong bóng của mình nền espresso, chữ ivory; của người khác nền trắng, viền sand. Tin từ ban quản trị có nhãn nhỏ "BQT" màu gold. Kênh chung của tòa hiển thị banner "Chỉ ban quản trị được gửi tin" thay cho ô nhập.
- **Bầu cử**: card ứng viên có ảnh tròn, tên serif, căn hộ, tiểu sử thu gọn và checkbox lớn. Có đồng hồ đếm ngược đến giờ đóng phiếu. Kết quả là thanh ngang màu gold trên nền linen.
- Bottom sheet cho form ngắn như đăng ký khách hoặc chọn giờ tiện ích; màn hình đầy đủ cho form dài như kê khai.
- Vùng chạm tối thiểu 44×44, hỗ trợ cỡ chữ hệ thống lớn.

## QUY TẮC ĐỒNG BỘ WEB ↔ MOBILE
1. Dùng chung **một bộ design token** (màu, cỡ chữ, khoảng cách, bo góc, thời lượng chuyển động), lưu tại `docs/design-tokens.json`. Web sinh ra CSS variables và Less, Flutter sinh ra `app_theme.dart`.
2. Cùng tên gọi và màu cho mỗi trạng thái nghiệp vụ, ví dụ "Quá hạn" luôn là đỏ gạch `#9C3D30` trên nền `#F4E1DC`.
3. Cùng bộ icon, cùng độ nét.
4. Cùng định dạng dữ liệu: tiền `1.250.000 ₫`, ngày `02/12/2026`, giờ `14:30`, kỳ `Tháng 12/2026`.
5. Cùng các mẫu component: thẻ hóa đơn, thẻ phản ánh, bong bóng chat, thanh kết quả bầu cử trông giống nhau trên cả hai nền tảng, chỉ khác mật độ hiển thị.

## MÀN HÌNH CẦN THIẾT KẾ
**Dùng chung:** Đăng nhập. Bố cục chia đôi trên web: nửa trái nền espresso có logo serif gold và một câu slogan ngắn, nửa phải là form trên nền ivory. Mobile xếp dọc.

**Web quản trị:** Dashboard (KPI, doanh thu theo kỳ, công nợ, phản ánh tồn) · Danh sách căn hộ (1 tòa duy nhất, 16 tầng × 14 căn = 224 căn; lọc theo tầng, trạng thái; có chế độ sơ đồ tầng dạng lưới ô căn) · Chi tiết căn hộ (tab Nhân khẩu / Hóa đơn / Xe / Phản ánh) · Nhập chỉ số điện nước (bảng nhập nhanh, di chuyển bằng phím) · Hóa đơn (xác nhận Tiền mặt & VietQR) · Phản ánh (bảng và chế độ Kanban theo trạng thái) · Chat (3 cột: danh sách phòng, hội thoại, thông tin) · Kê khai (danh sách từng căn hộ + duyệt nhanh + drawer đối chiếu trước/sau) · Tạo khảo sát · Bầu cử (quản lý ứng viên và kết quả trực tiếp).

**App và web cư dân:** Trang chủ · Hóa đơn (danh sách, chi tiết, thanh toán, kết quả) · Gửi phản ánh kèm ảnh và theo dõi tiến độ dạng timeline · Thông báo · Xe · Khách · Đặt tiện ích (chọn ngày, các khung giờ dạng chip, khung đã kín bị gạch) · Cộng đồng (danh sách phòng chat, màn hình chat) · Kê khai · Khảo sát · Bầu cử · Tài khoản.

## YÊU CẦU ĐẦU RA
- Với mỗi màn hình: bố cục, thứ bậc thông tin, các trạng thái (đang tải, rỗng, lỗi, thành công), hành vi responsive (web: 1440 / 1024 / 768; mobile: 360–430px) và chuyển động áp dụng.
- Dữ liệu mẫu tiếng Việt chân thực: tên người Việt, mã căn `05.03`, số tiền VND, địa chỉ 341 Khuông Việt, quận Tân Phú.
- Nếu xuất code: Angular dùng ng-zorro và SCSS với CSS variables theo token ở trên; Flutter dùng `ThemeData` tập trung trong `app_theme.dart`, không hard-code màu trong widget.
