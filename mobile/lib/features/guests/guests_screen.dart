import 'package:flutter/material.dart';

import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/bottom_action_bar.dart';
import '../../widgets/empty_view.dart';
import '../../widgets/form_sheet.dart';
import '../../widgets/icon_box.dart';
import '../../widgets/labeled_field.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';

class GuestsScreen extends StatelessWidget {
  const GuestsScreen({super.key});

  Future<void> _register(BuildContext context) async {
    final ok = await showFormSheet<bool>(context, builder: (_) => const _RegisterGuestSheet());
    if (ok == true && context.mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Đã đăng ký khách. Bảo vệ sẽ đối chiếu khi khách đến.')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Khách', style: AppText.h2)),
      body: ValueListenableBuilder(
        valueListenable: DemoStore.guests,
        builder: (context, list, _) {
          if (list.isEmpty) {
            return EmptyView(
              icon: AppIcons.guest,
              message: 'Chưa có khách nào. Đăng ký trước để khách vào tòa nhà nhanh hơn.',
              actionLabel: 'Đăng ký khách',
              onAction: () => _register(context),
            );
          }
          final now = DateTime.now();
          final upcoming = list.where((g) => g.isUpcoming(now)).toList()
            ..sort((a, b) => a.visitDate.compareTo(b.visitDate));
          final past = list.where((g) => !g.isUpcoming(now)).toList()
            ..sort((a, b) => b.visitDate.compareTo(a.visitDate));

          var i = 0;
          Widget tile(Guest g) => Padding(
            padding: const EdgeInsets.only(bottom: AppSpace.s3),
            child: StaggerIn(
              index: i++,
              child: _GuestCard(guest: g),
            ),
          );

          return ListView(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
            children: [
              const Overline('Sắp đến'),
              const SizedBox(height: AppSpace.s3),
              if (upcoming.isEmpty)
                Padding(
                  padding: const EdgeInsets.only(bottom: AppSpace.s3),
                  child: Text('Không có khách sắp đến.', style: AppText.bodySecondary),
                ),
              for (final g in upcoming) tile(g),
              if (past.isNotEmpty) ...[
                const SizedBox(height: AppSpace.s4),
                const Overline('Đã qua'),
                const SizedBox(height: AppSpace.s3),
                for (final g in past) tile(g),
              ],
            ],
          );
        },
      ),
      bottomNavigationBar: BottomActionBar(
        child: FilledButton.icon(
          onPressed: () => _register(context),
          icon: const Icon(AppIcons.add, size: 20),
          label: const Text('Đăng ký khách'),
        ),
      ),
    );
  }
}

String _dayLabel(DateTime d) {
  final now = DateTime.now();
  if (Fmt.sameDay(d, now)) return 'Hôm nay';
  if (Fmt.sameDay(d, now.add(const Duration(days: 1)))) return 'Ngày mai';
  return Fmt.date(d);
}

class _GuestCard extends StatelessWidget {
  const _GuestCard({required this.guest});

  final Guest guest;

  Future<void> _cancel(BuildContext context) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Hủy đăng ký khách?'),
        content: Text('${guest.name} sẽ không còn trong danh sách khách của bảo vệ.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ lại')),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            child: const Text('Hủy đăng ký'),
          ),
        ],
      ),
    );
    if (ok == true) DemoStore.cancelGuest(guest); // TODO: PATCH /api/guests/{id}/cancel
  }

  @override
  Widget build(BuildContext context) {
    final g = guest;
    final muted = g.status == GuestStatus.cancelled;
    final icon = switch (g.status) {
      GuestStatus.registered => AppIcons.guest,
      GuestStatus.checkedIn => AppIcons.checkIn,
      GuestStatus.checkedOut => AppIcons.guestDone,
      GuestStatus.cancelled => AppIcons.guestCancelled,
    };
    final details = [
      g.phone,
      if (g.idNumber != null) 'CCCD ${g.idNumber}',
      if (g.plate != null) 'Xe ${g.plate}',
    ];

    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              IconBox(icon, color: muted ? AppColors.textSecondary : AppColors.walnut),
              const SizedBox(width: AppSpace.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(g.name, style: AppText.h3.copyWith(color: muted ? AppColors.textSecondary : null)),
                    const SizedBox(height: 2),
                    // Mỗi giấy tờ một dòng để số CCCD / biển số không bị ngắt giữa chừng.
                    for (final line in details)
                      Text(
                        line,
                        style: AppText.bodySecondary.copyWith(
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpace.s2),
              StatusChip(label: g.status.label, tone: g.status.tone),
            ],
          ),
          if (g.note != null) ...[
            const SizedBox(height: AppSpace.s3),
            Text('“${g.note}”', style: AppText.bodySecondary.copyWith(fontStyle: FontStyle.italic)),
          ],
          const SizedBox(height: AppSpace.s3),
          const Divider(),
          SizedBox(height: g.status == GuestStatus.registered ? AppSpace.s1 : AppSpace.s3),
          Row(
            children: [
              const Icon(AppIcons.calendar, size: 18, color: AppColors.textSecondary),
              const SizedBox(width: AppSpace.s2),
              Expanded(
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: _dayLabel(g.visitDate), style: AppText.numeric(14)),
                      if (g.checkInAt != null)
                        TextSpan(
                          text:
                              '  ·  vào ${Fmt.time(g.checkInAt!)}'
                              '${g.checkOutAt != null ? ' – ra ${Fmt.time(g.checkOutAt!)}' : ''}',
                          style: AppText.bodySecondary.copyWith(
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              if (g.status == GuestStatus.registered)
                TextButton(onPressed: () => _cancel(context), child: const Text('Hủy đăng ký')),
            ],
          ),
        ],
      ),
    );
  }
}

class _RegisterGuestSheet extends StatefulWidget {
  const _RegisterGuestSheet();

  @override
  State<_RegisterGuestSheet> createState() => _RegisterGuestSheetState();
}

class _RegisterGuestSheetState extends State<_RegisterGuestSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _idNumber = TextEditingController();
  final _plate = TextEditingController();
  final _note = TextEditingController();
  final _dateText = TextEditingController();
  DateTime? _date;

  @override
  void initState() {
    super.initState();
    final n = DateTime.now();
    _setDate(DateTime(n.year, n.month, n.day));
  }

  @override
  void dispose() {
    for (final c in [_name, _phone, _idNumber, _plate, _note, _dateText]) {
      c.dispose();
    }
    super.dispose();
  }

  void _setDate(DateTime d) {
    _date = d;
    _dateText.text = '${_dayLabel(d)}${_dayLabel(d) == Fmt.date(d) ? '' : ' · ${Fmt.date(d)}'}';
  }

  Future<void> _pickDate() async {
    final today = DateTime.now();
    final first = DateTime(today.year, today.month, today.day);
    final picked = await showDatePicker(
      context: context,
      initialDate: _date ?? first,
      firstDate: first,
      lastDate: first.add(const Duration(days: 30)),
      helpText: 'Ngày khách đến',
    );
    if (picked != null) setState(() => _setDate(picked));
  }

  String? _opt(TextEditingController c) => c.text.trim().isEmpty ? null : c.text.trim();

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    DemoStore.addGuest(
      name: _name.text.trim(),
      phone: _phone.text.trim(),
      visitDate: _date!,
      idNumber: _opt(_idNumber),
      plate: _opt(_plate)?.toUpperCase(),
      note: _opt(_note),
    );
    Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    return FormSheet(
      formKey: _formKey,
      title: 'Đăng ký khách',
      subtitle: 'Khách xuất trình giấy tờ tùy thân tại sảnh, bảo vệ đối chiếu theo thông tin này.',
      submitLabel: 'Đăng ký',
      onSubmit: _submit,
      children: [
        LabeledField(
          label: 'Họ tên khách',
          required: true,
          child: TextFormField(
            controller: _name,
            textCapitalization: TextCapitalization.words,
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(hintText: 'VD: Trần Thị Mai'),
            validator: (v) => (v ?? '').trim().isEmpty ? 'Vui lòng nhập họ tên khách' : null,
          ),
        ),
        formGap,
        LabeledField(
          label: 'Số điện thoại',
          required: true,
          child: TextFormField(
            controller: _phone,
            keyboardType: TextInputType.phone,
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(prefixIcon: Icon(AppIcons.phone, size: 20)),
            validator: (v) {
              final d = (v ?? '').replaceAll(RegExp(r'\D'), '');
              if (d.isEmpty) return 'Vui lòng nhập số điện thoại';
              if (d.length < 10 || d.length > 11) return 'Số điện thoại chưa đúng';
              return null;
            },
          ),
        ),
        formGap,
        LabeledField(
          label: 'Ngày đến',
          required: true,
          child: TextFormField(
            controller: _dateText,
            readOnly: true,
            onTap: _pickDate,
            decoration: const InputDecoration(
              prefixIcon: Icon(AppIcons.calendar, size: 20),
              suffixIcon: Icon(AppIcons.chevronRight, size: 18),
            ),
          ),
        ),
        formGap,
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: LabeledField(
                label: 'CCCD',
                child: TextFormField(
                  controller: _idNumber,
                  keyboardType: TextInputType.number,
                  textInputAction: TextInputAction.next,
                  validator: (v) {
                    final s = (v ?? '').trim();
                    if (s.isNotEmpty && !RegExp(r'^\d{12}$').hasMatch(s)) return 'Cần đủ 12 số';
                    return null;
                  },
                ),
              ),
            ),
            const SizedBox(width: AppSpace.s3),
            Expanded(
              child: LabeledField(
                label: 'Biển số xe',
                child: TextFormField(
                  controller: _plate,
                  textCapitalization: TextCapitalization.characters,
                  textInputAction: TextInputAction.next,
                ),
              ),
            ),
          ],
        ),
        formGap,
        LabeledField(
          label: 'Ghi chú cho bảo vệ',
          child: TextFormField(
            controller: _note,
            maxLines: 2,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(hintText: 'VD: Thợ sửa điều hòa, cho lên bằng thang hàng'),
          ),
        ),
      ],
    );
  }
}
