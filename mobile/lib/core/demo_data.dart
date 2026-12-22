import 'models.dart';

/// Dữ liệu mẫu để dựng giao diện khi chưa nối backend. Xóa khi đã có API.
abstract final class DemoData {
  static const profile = ResidentProfile(
    fullName: 'Nguyễn Văn Minh',
    salutation: 'anh Minh',
    apartmentCode: 'A-05.03',
    building: 'Block A',
    phone: '0903 412 678',
  );

  static final invoices = <Invoice>[
    Invoice(
      code: 'HD-2612-A0503',
      period: DateTime(2026, 12),
      dueDate: DateTime(2026, 12, 15),
      status: InvoiceStatus.unpaid,
      items: const [
        InvoiceItem(name: 'Phí quản lý', detail: '78,5 m² × 12.000 ₫', amount: 942000),
        InvoiceItem(name: 'Tiền điện', detail: '312 kWh · bậc thang', amount: 896450),
        InvoiceItem(name: 'Tiền nước', detail: '14 m³ × 18.000 ₫', amount: 252000),
        InvoiceItem(name: 'Gửi xe', detail: '1 ô tô · 1 xe máy', amount: 1320000),
      ],
    ),
    Invoice(
      code: 'HD-2611-A0503',
      period: DateTime(2026, 11),
      dueDate: DateTime(2026, 11, 15),
      status: InvoiceStatus.paid,
      paidAt: DateTime(2026, 11, 9, 20, 14),
      items: const [
        InvoiceItem(name: 'Phí quản lý', detail: '78,5 m² × 12.000 ₫', amount: 942000),
        InvoiceItem(name: 'Tiền điện', detail: '285 kWh · bậc thang', amount: 808900),
        InvoiceItem(name: 'Tiền nước', detail: '13 m³ × 18.000 ₫', amount: 234000),
        InvoiceItem(name: 'Gửi xe', detail: '1 ô tô · 1 xe máy', amount: 1320000),
      ],
    ),
    Invoice(
      code: 'HD-2610-A0503',
      period: DateTime(2026, 10),
      dueDate: DateTime(2026, 10, 15),
      status: InvoiceStatus.paid,
      paidAt: DateTime(2026, 10, 12, 8, 41),
      items: const [
        InvoiceItem(name: 'Phí quản lý', detail: '78,5 m² × 12.000 ₫', amount: 942000),
        InvoiceItem(name: 'Tiền điện', detail: '341 kWh · bậc thang', amount: 985300),
        InvoiceItem(name: 'Tiền nước', detail: '15 m³ × 18.000 ₫', amount: 270000),
        InvoiceItem(name: 'Gửi xe', detail: '1 ô tô · 1 xe máy', amount: 1320000),
      ],
    ),
  ];

  static final announcements = <Announcement>[
    Announcement(
      title: 'Bảo trì thang máy số 2 – Block A',
      summary: 'Thang máy số 2 tạm ngưng từ 8:00 đến 11:30 ngày 05/12/2026 để bảo trì định kỳ.',
      publishedAt: DateTime(2026, 12, 2, 9, 15),
      important: true,
      body:
          'Kính gửi quý cư dân Block A,\n\n'
          'Ban quản lý thông báo thang máy số 2 sẽ tạm ngưng hoạt động từ 8:00 đến 11:30 ngày 05/12/2026 '
          'để đơn vị Thang máy Thiên Nam bảo trì định kỳ theo hợp đồng.\n\n'
          'Trong thời gian này, quý cư dân vui lòng sử dụng thang máy số 1 và số 3. Cư dân cần vận chuyển '
          'đồ cồng kềnh xin liên hệ lễ tân để được sắp xếp thang hàng.\n\n'
          'Rất mong quý cư dân thông cảm.',
    ),
    Announcement(
      title: 'Lịch phun thuốc diệt côn trùng tháng 12',
      summary: 'Khu vực hầm xe và hành lang các tầng sẽ được phun thuốc vào sáng thứ Bảy 07/12.',
      publishedAt: DateTime(2026, 12, 1, 16, 40),
      body:
          'Khu vực hầm xe B1, B2 và hành lang các tầng sẽ được phun thuốc diệt muỗi, gián từ 7:00 đến '
          '10:00 sáng thứ Bảy 07/12/2026.\n\n'
          'Quý cư dân vui lòng đóng cửa căn hộ, không để trẻ nhỏ và vật nuôi ra hành lang trong thời gian '
          'phun. Thuốc sử dụng đạt chuẩn Bộ Y tế, an toàn sau 2 giờ.',
    ),
    Announcement(
      title: 'Mời tham gia khảo sát chất lượng dịch vụ năm 2026',
      summary: 'Ý kiến của cư dân giúp ban quản lý cải thiện dịch vụ. Khảo sát mở đến hết 20/12.',
      publishedAt: DateTime(2026, 11, 29, 10, 0),
      body:
          'Ban quản lý trân trọng mời quý cư dân dành 3 phút tham gia khảo sát chất lượng dịch vụ năm 2026 '
          'tại mục Tiện ích → Khảo sát trên ứng dụng.\n\n'
          'Khảo sát mở đến hết ngày 20/12/2026. Kết quả tổng hợp sẽ được công bố tại hội nghị cư dân cuối năm.',
    ),
    Announcement(
      title: 'Đợt kê khai nhân khẩu kỳ II/2026',
      summary: 'Các hộ vui lòng cập nhật thành viên đang cư trú trước ngày 31/12/2026.',
      publishedAt: DateTime(2026, 11, 28, 8, 30),
      body:
          'Theo quy định của phường, ban quản lý tổ chức đợt kê khai nhân khẩu kỳ II/2026 từ 25/11 đến '
          '31/12/2026.\n\n'
          'Chủ hộ vui lòng kiểm tra và cập nhật danh sách thành viên đang cư trú tại mục Tiện ích → Kê khai. '
          'Thành viên từ 14 tuổi trở lên cần có số CCCD.',
    ),
  ];
}
