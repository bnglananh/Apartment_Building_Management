# Khuông Việt Residence — Mobile App (Flutter)

Ứng dụng di động dành cho **cư dân & chủ hộ** **Chung cư Khuông Việt** (1 tòa duy nhất, 16 tầng × 14 căn = 224 căn hộ), đồng bộ design system với Web (`docs/design-tokens.json`) và kết nối trực tiếp Backend REST API + STOMP WebSocket.

## Tính năng chính
- **Trang chủ**: tổng quan căn hộ, thẻ hóa đơn kỳ hiện tại, lối tắt dịch vụ nhanh, bảng tin mới.
- **Hóa đơn**: danh sách, chi tiết khoản thu, thanh toán **VietQR** (hiển thị mã QR tự động sinh theo hóa đơn + xác nhận) hoặc hướng dẫn đóng **Tiền mặt** tại văn phòng BQL.
- **Phản ánh & sửa chữa**: gửi phản ánh kèm ảnh (`image_picker`), theo dõi timeline tiến độ, đánh giá.
- **Tiện ích & Vận hành**: đăng ký xe, đăng ký khách đến thăm, đặt tiện ích (chọn ngày & khung giờ).
- **Cộng đồng**: chat realtime (kênh tòa chỉ đọc, nhóm tầng, nhắn BQL), kê khai nhân khẩu, khảo sát, bầu cử BQT realtime.
- **Thông báo & Tài khoản**: thông báo cá nhân realtime (`NotificationProvider`), cập nhật hồ sơ & đổi mật khẩu.

## Cấu trúc chính (`lib/`)
```text
lib/
├── core/          # config.dart, api_client.dart, app_store.dart, stomp_client.dart, models.dart, format.dart, theme/
├── providers/     # auth_provider.dart, notification_provider.dart
├── widgets/       # Thành phần UI dùng chung (status_chip, section_card, app_bottom_nav...)
└── features/      # Các màn hình theo từng nghiệp vụ
```

## Cách chạy

Đảm bảo **Backend đang chạy tại `http://localhost:8080`**, sau đó:

```bash
flutter pub get
flutter run
```

Kết nối Backend tùy theo môi trường:
- **Android Emulator:** mặc định `http://10.0.2.2:8080`.
- **iOS Simulator / Web / Desktop:** mặc định `http://localhost:8080`.
- **Điện thoại thật (cùng Wi-Fi):**
  ```bash
  flutter run --dart-define=API_BASE_URL=http://<IP_MAY_TINH>:8080
  ```

> App kết nối trực tiếp 100% Backend API thông qua `AppStore` và `ApiClient` (không dùng dữ liệu mẫu cục bộ).

## Kiểm tra code
```bash
flutter analyze
```

Xem tổng quan toàn bộ hệ thống và danh sách tài khoản mẫu tại [../README.md](../README.md).
