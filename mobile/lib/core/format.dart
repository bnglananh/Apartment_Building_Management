import 'package:intl/intl.dart';

/// Định dạng dữ liệu thống nhất với web: 1.250.000 ₫ · 02/12/2026 · 14:30 · Tháng 12/2026.
abstract final class Fmt {
  static final _vnd = NumberFormat('#,##0', 'vi_VN');
  static final _date = DateFormat('dd/MM/yyyy');
  static final _time = DateFormat('HH:mm');
  static final _period = DateFormat('MM/yyyy');

  static String vnd(num amount) => '${_vnd.format(amount)} ₫';
  static String date(DateTime d) => _date.format(d);
  static String time(DateTime d) => _time.format(d);
  static String period(DateTime d) => 'Tháng ${_period.format(d)}';

  /// "Vừa xong", "15 phút trước", "3 giờ trước", "2 ngày trước", quá 1 tuần thì ra ngày.
  static String relative(DateTime at, [DateTime? now]) {
    final d = (now ?? DateTime.now()).difference(at);
    if (d.inMinutes < 1) return 'Vừa xong';
    if (d.inHours < 1) return '${d.inMinutes} phút trước';
    if (d.inDays < 1) return '${d.inHours} giờ trước';
    if (d.inDays < 7) return '${d.inDays} ngày trước';
    return date(at);
  }

  static bool sameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;

  /// Lời chào theo giờ trong ngày.
  static String greeting(DateTime now) {
    final h = now.hour;
    if (h < 11) return 'Chào buổi sáng';
    if (h < 14) return 'Chào buổi trưa';
    if (h < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  }
}
