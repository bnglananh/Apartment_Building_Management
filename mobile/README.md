# Khuông Việt Residence — Mobile App (Flutter)

Ứng dụng di động dành cho **cư dân & chủ hộ** chung cư Khuông Việt Residence, đồng bộ design system với Web (`docs/design-tokens.json`).

## Tính năng chính
- **Trang chủ**: tổng quan căn hộ, thẻ hóa đơn kỳ hiện tại, lối tắt dịch vụ nhanh, bảng tin mới.
- **Hóa đơn**: danh sách, chi tiết khoản thu, thanh toán online.
- **Phản ánh & sửa chữa**: gửi phản ánh kèm ảnh (`image_picker`), theo dõi timeline tiến độ, đánh giá.
- **Tiện ích & Vận hành**: đăng ký xe, đăng ký khách đến thăm, đặt tiện ích (chọn ngày & khung giờ).
- **Cộng đồng**: chat realtime (kênh tòa chỉ đọc, nhóm tầng, nhắn BQL), kê khai nhân khẩu, khảo sát, bầu cử BQT realtime.
- **Thông báo & Tài khoản**: thông báo cá nhân realtime (`NotificationProvider`), cập nhật hồ sơ.

## Cấu trúc chính (`lib/`)
```text
lib/
├── core/          # config.dart, api_client.dart, stomp_client.dart, models.dart, theme/
├── providers/     # auth_provider.dart, notification_provider.dart
├── widgets/       # Thành phần UI dùng chung (status_chip, section_card, app_bottom_nav...)
└── features/      # Các màn hình theo từng nghiệp vụ
```

## Cách chạy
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

> Khi Backend chưa chạy, app tự động dùng dữ liệu mẫu cục bộ (`DemoStore`) để xem trước giao diện.

## Kiểm tra code
```bash
flutter analyze
```

Xem tổng quan toàn bộ hệ thống tại [../README.md](../README.md).
