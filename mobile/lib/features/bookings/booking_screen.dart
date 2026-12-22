import 'package:flutter/material.dart';

import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/bottom_action_bar.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import 'amenities_screen.dart';

const _weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

class BookingScreen extends StatefulWidget {
  const BookingScreen({super.key, required this.amenity});

  final Amenity amenity;

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  late final DateTime _today = DateUtils.dateOnly(DateTime.now());
  late DateTime _day = _today;
  int? _start; // giờ bắt đầu đã chọn
  int? _end; // giờ kết thúc (không bao gồm)

  Amenity get a => widget.amenity;

  bool _isPast(int hour) => DateUtils.isSameDay(_day, _today) && hour <= DateTime.now().hour;

  void _selectDay(DateTime d) => setState(() {
    _day = d;
    _start = _end = null;
  });

  /// Chọn khung liên tiếp: chạm khung kề bên để nối dài (tối đa maxHours), chạm chỗ khác để chọn lại.
  void _tapSlot(int h) => setState(() {
    final s = _start, e = _end;
    if (s == null || e == null) {
      _start = h;
      _end = h + 1;
    } else if (h == e && e - s < a.maxHours) {
      _end = e + 1;
    } else if (h == s - 1 && e - s < a.maxHours) {
      _start = h;
    } else if (h >= s && h < e && e - s > 1) {
      // Bỏ chọn khung ở đầu/cuối dải
      if (h == s) {
        _start = s + 1;
      } else if (h == e - 1) {
        _end = e - 1;
      } else {
        _start = h;
        _end = h + 1;
      }
    } else if (h == s && e - s == 1) {
      _start = _end = null;
    } else {
      _start = h;
      _end = h + 1;
    }
  });

  Future<void> _confirm() async {
    final booking = AmenityBooking(amenity: a, date: _day, startHour: _start!, endHour: _end!);
    final ok = await showModalBottomSheet<bool>(
      context: context,
      showDragHandle: true,
      builder: (context) => _ConfirmSheet(booking: booking),
    );
    if (ok != true || !mounted) return;
    DemoStore.addBooking(booking); // TODO: POST /api/amenity-bookings (server chặn trùng giờ)
    final messenger = ScaffoldMessenger.of(context);
    Navigator.of(context).pop();
    messenger.showSnackBar(
      SnackBar(
        content: Text('Đã đặt ${a.name} ${hourLabel(booking.startHour)}–${hourLabel(booking.endHour)}'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final taken = DemoStore.takenHours(a, _day);
    final hours = [for (var h = a.openHour; h < a.closeHour; h++) h];
    final selected = _start != null;

    return Scaffold(
      appBar: AppBar(title: Text(a.name, style: AppText.h2)),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
        children: [
          SectionCard(
            child: Row(
              children: [
                Icon(amenityIcon(a), size: 28, color: AppColors.walnut),
                const SizedBox(width: AppSpace.s4),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(a.location, style: AppText.body),
                      const SizedBox(height: 2),
                      Text(
                        'Mở cửa ${hourLabel(a.openHour)}–${hourLabel(a.closeHour)} · ${priceLabel(a.pricePerHour)}',
                        style: AppText.caption,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpace.s6),
          const Overline('Chọn ngày'),
          const SizedBox(height: AppSpace.s3),
          SizedBox(
            height: 68,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: 14,
              separatorBuilder: (_, _) => const SizedBox(width: AppSpace.s2),
              itemBuilder: (_, i) {
                final d = _today.add(Duration(days: i));
                return _DayChip(
                  date: d,
                  label: i == 0 ? 'Hôm nay' : _weekdays[d.weekday - 1],
                  selected: DateUtils.isSameDay(d, _day),
                  onTap: () => _selectDay(d),
                );
              },
            ),
          ),
          const SizedBox(height: AppSpace.s6),
          Row(
            children: [
              const Expanded(child: Overline('Chọn khung giờ')),
              Text('Tối đa ${a.maxHours} giờ liên tiếp', style: AppText.caption),
            ],
          ),
          const SizedBox(height: AppSpace.s3),
          Wrap(
            spacing: AppSpace.s2,
            runSpacing: AppSpace.s2,
            children: [
              for (final h in hours)
                _SlotChip(
                  label: hourLabel(h),
                  unavailable: taken.contains(h) || _isPast(h),
                  full: taken.contains(h),
                  selected: _start != null && h >= _start! && h < _end!,
                  onTap: () => _tapSlot(h),
                ),
            ],
          ),
          const SizedBox(height: AppSpace.s4),
          const _Legend(),
        ],
      ),
      bottomNavigationBar: BottomActionBar(
        child: Row(
          children: [
            Expanded(
              child: AnimatedSwitcher(
                duration: AppMotion.fast,
                layoutBuilder: (current, previous) =>
                    Stack(alignment: Alignment.centerLeft, children: [...previous, ?current]),
                child: selected
                    ? Column(
                        key: ValueKey('$_start-$_end'),
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            '${hourLabel(_start!)}–${hourLabel(_end!)} · ${_end! - _start!} giờ',
                            style: AppText.numeric(15),
                          ),
                          Text(
                            a.pricePerHour == 0 ? 'Miễn phí' : Fmt.vnd(a.pricePerHour * (_end! - _start!)),
                            style: AppText.caption,
                          ),
                        ],
                      )
                    : Text('Chưa chọn khung giờ', key: const ValueKey('none'), style: AppText.bodySecondary),
              ),
            ),
            const SizedBox(width: AppSpace.s3),
            FilledButton(onPressed: selected ? _confirm : null, child: const Text('Đặt lịch')),
          ],
        ),
      ),
    );
  }
}

class _DayChip extends StatelessWidget {
  const _DayChip({required this.date, required this.label, required this.selected, required this.onTap});

  final DateTime date;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fg = selected ? AppColors.ivory : AppColors.espresso;
    return AnimatedContainer(
      duration: AppMotion.fast,
      curve: AppMotion.standard,
      width: 60,
      decoration: BoxDecoration(
        color: selected ? AppColors.espresso : AppColors.white,
        borderRadius: AppRadius.controlAll,
        border: Border.all(color: selected ? AppColors.espresso : AppColors.sand),
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: AppRadius.controlAll,
          onTap: onTap,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                label,
                style: AppText.caption.copyWith(
                  fontSize: 11,
                  color: selected ? AppColors.onDarkMuted : AppColors.textSecondary,
                ),
              ),
              const SizedBox(height: 2),
              Text('${date.day}'.padLeft(2, '0'), style: AppText.numeric(17, color: fg)),
            ],
          ),
        ),
      ),
    );
  }
}

/// Khung giờ dạng chip. Khung đã kín bị gạch ngang; khung đã qua thì mờ.
class _SlotChip extends StatelessWidget {
  const _SlotChip({
    required this.label,
    required this.unavailable,
    required this.full,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool unavailable;
  final bool full;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final Color bg = selected ? AppColors.espresso : (unavailable ? AppColors.linen : AppColors.white);
    final Color fg = selected
        ? AppColors.ivory
        : (unavailable ? AppColors.textSecondary.withValues(alpha: 0.7) : AppColors.espresso);

    return Semantics(
      button: true,
      enabled: !unavailable,
      selected: selected,
      label: full ? '$label, đã kín' : label,
      child: AnimatedContainer(
        duration: AppMotion.fast,
        width: 76,
        height: 44,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: AppRadius.controlAll,
          border: Border.all(color: selected ? AppColors.espresso : AppColors.sand),
        ),
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: AppRadius.controlAll,
            onTap: unavailable ? null : onTap,
            child: Center(
              child: Text(
                label,
                style: AppText.numeric(
                  14,
                  weight: FontWeight.w500,
                  color: fg,
                ).copyWith(decoration: full ? TextDecoration.lineThrough : null, decorationColor: fg),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  const _Legend();

  @override
  Widget build(BuildContext context) {
    Widget item(Color bg, Color border, String text, {bool strike = false}) => Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 14,
          height: 14,
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(3),
            border: Border.all(color: border),
          ),
        ),
        const SizedBox(width: 6),
        Text(text, style: AppText.caption.copyWith(decoration: strike ? TextDecoration.lineThrough : null)),
      ],
    );

    return Wrap(
      spacing: AppSpace.s4,
      runSpacing: AppSpace.s2,
      children: [
        item(AppColors.white, AppColors.sand, 'Còn trống'),
        item(AppColors.espresso, AppColors.espresso, 'Đang chọn'),
        item(AppColors.linen, AppColors.sand, 'Đã kín', strike: true),
      ],
    );
  }
}

class _ConfirmSheet extends StatelessWidget {
  const _ConfirmSheet({required this.booking});

  final AmenityBooking booking;

  @override
  Widget build(BuildContext context) {
    final b = booking;
    final d = b.date;
    Widget row(String label, String value) => Padding(
      padding: const EdgeInsets.only(bottom: AppSpace.s2),
      child: Row(
        children: [
          Expanded(child: Text(label, style: AppText.bodySecondary)),
          Text(value, style: AppText.numeric(15, weight: FontWeight.w500)),
        ],
      ),
    );

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(AppSpace.s6, 0, AppSpace.s6, AppSpace.s4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const PageTitle('Xác nhận đặt lịch'),
            const SizedBox(height: AppSpace.s6),
            row('Tiện ích', b.amenity.name),
            row('Ngày', '${_weekdays[d.weekday - 1]}, ${Fmt.date(d)}'),
            row('Thời gian', '${hourLabel(b.startHour)}–${hourLabel(b.endHour)}'),
            row('Chi phí', b.price == 0 ? 'Miễn phí' : Fmt.vnd(b.price)),
            const SizedBox(height: AppSpace.s2),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(AppIcons.info, size: 16, color: AppColors.textSecondary),
                const SizedBox(width: AppSpace.s2),
                Expanded(
                  child: Text(
                    'Vui lòng có mặt đúng giờ. Bạn có thể hủy lịch trước giờ bắt đầu.',
                    style: AppText.caption,
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppSpace.s6),
            FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Xác nhận')),
            const SizedBox(height: AppSpace.s2),
            OutlinedButton(onPressed: () => Navigator.pop(context, false), child: const Text('Quay lại')),
          ],
        ),
      ),
    );
  }
}
