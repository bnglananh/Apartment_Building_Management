import 'package:flutter/material.dart';

import '../core/demo_store.dart';
import '../core/models.dart';
import '../core/theme/app_icons.dart';
import 'bookings/amenities_screen.dart';
import 'chat/chat_rooms_screen.dart';
import 'declaration/declaration_screen.dart';
import 'elections/election_screen.dart';
import 'guests/guests_screen.dart';
import 'requests/requests_screen.dart';
import 'surveys/surveys_screen.dart';
import 'vehicles/vehicles_screen.dart';

/// Các tính năng cư dân, dùng chung cho lối tắt Trang chủ và tab Tiện ích.
enum Feature {
  requests('Phản ánh', 'Báo sự cố, theo dõi tiến độ sửa chữa', AppIcons.request),
  vehicles('Xe', 'Đăng ký xe, thẻ gửi xe', AppIcons.vehicle),
  guests('Khách', 'Đăng ký khách đến thăm', AppIcons.guest),
  bookings('Đặt tiện ích', 'Gym, hồ bơi, BBQ, phòng đọc', AppIcons.booking),
  declaration('Kê khai', 'Kê khai nhân khẩu định kỳ', AppIcons.declaration),
  surveys('Khảo sát', 'Góp ý cho ban quản lý', AppIcons.survey),
  elections('Bầu cử', 'Bầu ban quản trị', AppIcons.election),
  messageBoard('Nhắn BQL', 'Hỗ trợ riêng cho căn hộ', AppIcons.chat);

  const Feature(this.label, this.description, this.icon);
  final String label;
  final String description;
  final IconData icon;

  /// Tất cả tính năng cư dân đã có màn hình.
  bool get ready => true;
}

void openFeature(BuildContext context, Feature f) {
  if (f == Feature.messageBoard) {
    openChatRoom(context, DemoStore.rooms.firstWhere((r) => r.type == ChatRoomType.support));
    return;
  }
  final Widget page = switch (f) {
    Feature.requests => const RequestsScreen(),
    Feature.vehicles => const VehiclesScreen(),
    Feature.guests => const GuestsScreen(),
    Feature.bookings => const AmenitiesScreen(),
    Feature.declaration => const DeclarationScreen(),
    Feature.surveys => const SurveysScreen(),
    Feature.elections => const ElectionScreen(),
    Feature.messageBoard => const SizedBox.shrink(),
  };
  Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));
}
