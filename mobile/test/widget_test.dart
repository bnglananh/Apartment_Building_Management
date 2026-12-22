import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:khuong_viet_resident/core/format.dart';
import 'package:khuong_viet_resident/main.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  test('Định dạng dữ liệu khớp quy ước web', () {
    expect(Fmt.vnd(1250000), '1.250.000 ₫');
    expect(Fmt.date(DateTime(2026, 12, 2)), '02/12/2026');
    expect(Fmt.time(DateTime(2026, 12, 2, 14, 30)), '14:30');
    expect(Fmt.period(DateTime(2026, 12)), 'Tháng 12/2026');
  });

  testWidgets('Mở app vào màn hình đăng nhập', (tester) async {
    await tester.pumpWidget(const KhuongVietApp());
    expect(find.text('KHUÔNG VIỆT'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Đăng nhập'), findsOneWidget);
  });
}
