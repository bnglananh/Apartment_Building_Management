import 'package:flutter/material.dart';

/// Design token — khớp với docs/design-tokens.json.
/// Widget không hard-code màu: luôn lấy từ đây hoặc từ Theme.
abstract final class AppColors {
  static const espresso = Color(0xFF3B2A20);
  static const espressoDeep = Color(0xFF33241B);
  static const walnut = Color(0xFF6B4F3A);
  static const gold = Color(0xFFB8924A);
  static const goldDeep = Color(0xFF7C5E26);
  /// Vàng sáng rực cho chữ / icon trên nền espresso (logo KHUÔNG VIỆT, lời chào trang chủ) — 10.9:1.
  static const goldLight = Color(0xFFF4D99B);
  /// Nền gold sáng + viền + chữ đậm cho huy hiệu / badge có chữ (tương phản 10.6:1, không bị chìm).
  static const goldSurface = Color(0xFFEAD29F);
  static const goldBorder = Color(0xFFC9A65E);
  static const onGold = Color(0xFF2A1C14);
  static const sand = Color(0xFFE8DCC8);
  static const sandSoft = Color(0xFFEFE6D8);
  static const ivory = Color(0xFFFAF7F2);
  static const linen = Color(0xFFF3ECE1);
  static const white = Color(0xFFFFFFFF);
  static const sage = Color(0xFF5F6F52);
  static const textSecondary = Color(0xFF6C5C4E);
  static const onDarkMuted = Color(0xFFE6DAC7);
  /// Chữ phụ trên nền espresso — màu đặc, đạt 5.7:1. Không dùng opacity thấp cho chữ trên nền tối.
  static const onDarkSubtle = Color(0xFFB5A590);
  static const placeholder = Color(0xFFA08F7C);
  static const ripple = Color(0x1FB8924A); // gold 12%
  static const error = Color(0xFF9C3D30);

  static const chart = [gold, walnut, sage, Color(0xFFC9B48A), Color(0xFF8C7B6B)];
}

/// Màu trạng thái nghiệp vụ: cùng tên, cùng màu trên web và mobile.
enum StatusTone {
  success(Color(0xFF5F6F52), Color(0xFFE9EDE3)),
  warning(Color(0xFF8A5A14), Color(0xFFF6EAD3)),
  error(Color(0xFF9C3D30), Color(0xFFF4E1DC)),
  info(Color(0xFF4E5D6A), Color(0xFFE5E9EC)),
  neutral(Color(0xFF6C5C4E), Color(0xFFEFE8DD));

  const StatusTone(this.fg, this.bg);
  final Color fg;
  final Color bg;
}

abstract final class AppSpace {
  static const s1 = 4.0;
  static const s2 = 8.0;
  static const s3 = 12.0;
  static const s4 = 16.0;
  static const s6 = 24.0;
  static const s8 = 32.0;
  static const s12 = 48.0;
}

abstract final class AppRadius {
  static const control = 6.0;
  static const card = 10.0;
  static const sheet = 14.0;

  static const controlAll = BorderRadius.all(Radius.circular(control));
  static const cardAll = BorderRadius.all(Radius.circular(card));
}

abstract final class AppShadows {
  static const level1 = [
    BoxShadow(color: Color(0x0F3B2A20), offset: Offset(0, 1), blurRadius: 2),
    BoxShadow(color: Color(0x0A3B2A20), offset: Offset(0, 1), blurRadius: 1),
  ];
  static const level2 = [BoxShadow(color: Color(0x1A3B2A20), offset: Offset(0, 8), blurRadius: 24)];
}

abstract final class AppMotion {
  static const fast = Duration(milliseconds: 150);
  static const base = Duration(milliseconds: 220);
  static const slow = Duration(milliseconds: 320);
  static const exit = Duration(milliseconds: 160);
  static const stagger = Duration(milliseconds: 40);
  static const staggerMax = 8;

  static const standard = Cubic(0.2, 0, 0, 1);
  static const exitCurve = Cubic(0.4, 0, 1, 1);

  /// Tôn trọng cài đặt giảm chuyển động của hệ thống.
  static bool reduced(BuildContext context) => MediaQuery.maybeDisableAnimationsOf(context) ?? false;
}
