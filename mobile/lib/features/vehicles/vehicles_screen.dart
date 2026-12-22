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

IconData vehicleIcon(VehicleType t) => switch (t) {
  VehicleType.motorbike => AppIcons.motorbike,
  VehicleType.car => AppIcons.vehicle,
  VehicleType.bicycle => AppIcons.bicycle,
  VehicleType.electricBike => AppIcons.electricBike,
};

/// Mở form đăng ký xe. [from]: đăng ký lại xe bị từ chối — điền sẵn, gửi xong thì thay bản cũ.
Future<void> _register(BuildContext context, {Vehicle? from}) async {
  final ok = await showFormSheet<bool>(context, builder: (_) => _RegisterVehicleSheet(from: from));
  if (ok != true || !context.mounted) return;
  if (from != null) DemoStore.removeVehicle(from);
  ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(content: Text('Đã gửi đăng ký. Ban quản lý sẽ duyệt trong 1–2 ngày làm việc.')),
  );
}

class VehiclesScreen extends StatelessWidget {
  const VehiclesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Xe', style: AppText.h2)),
      body: ValueListenableBuilder(
        valueListenable: DemoStore.vehicles,
        builder: (context, list, _) {
          if (list.isEmpty) {
            return EmptyView(
              icon: AppIcons.vehicle,
              message: 'Căn hộ chưa đăng ký xe nào. Đăng ký để được cấp thẻ gửi xe tại hầm.',
              actionLabel: 'Đăng ký xe',
              onAction: () => _register(context),
            );
          }
          final approved = list.where((v) => v.status == VehicleStatus.approved).length;
          return ListView(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
            children: [
              _Summary(total: list.length, approved: approved),
              const SizedBox(height: AppSpace.s6),
              const Overline('Xe của căn hộ'),
              const SizedBox(height: AppSpace.s3),
              for (var i = 0; i < list.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: AppSpace.s3),
                  child: StaggerIn(
                    index: i,
                    child: _VehicleCard(vehicle: list[i]),
                  ),
                ),
            ],
          );
        },
      ),
      bottomNavigationBar: BottomActionBar(
        child: FilledButton.icon(
          onPressed: () => _register(context),
          icon: const Icon(AppIcons.add, size: 20),
          label: const Text('Đăng ký xe mới'),
        ),
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({required this.total, required this.approved});

  final int total;
  final int approved;

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      child: Row(
        children: [
          Expanded(
            child: _Figure(value: '$approved', label: 'Thẻ xe đang dùng'),
          ),
          Container(width: 1, height: 40, color: AppColors.sand),
          const SizedBox(width: AppSpace.s4),
          Expanded(
            child: _Figure(value: '$total', label: 'Xe đã đăng ký'),
          ),
        ],
      ),
    );
  }
}

class _Figure extends StatelessWidget {
  const _Figure({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(value, style: AppText.figure(26)),
      Text(label, style: AppText.caption),
    ],
  );
}

class _VehicleCard extends StatelessWidget {
  const _VehicleCard({required this.vehicle});

  final Vehicle vehicle;

  Future<void> _withdraw(BuildContext context) async {
    final pending = vehicle.status == VehicleStatus.pending;
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(pending ? 'Rút đăng ký?' : 'Xóa khỏi danh sách?'),
        content: Text(
          pending
              ? 'Yêu cầu đăng ký ${vehicle.brand} sẽ bị hủy, ban quản lý không duyệt nữa.'
              : 'Xe ${vehicle.brand} sẽ được xóa khỏi danh sách. Bạn có thể đăng ký lại bất cứ lúc nào.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ lại')),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            child: Text(pending ? 'Rút đăng ký' : 'Xóa'),
          ),
        ],
      ),
    );
    if (ok == true) DemoStore.removeVehicle(vehicle); // TODO: DELETE /api/vehicles/{id}
  }

  @override
  Widget build(BuildContext context) {
    final v = vehicle;
    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              IconBox(vehicleIcon(v.type)),
              const SizedBox(width: AppSpace.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(v.plate ?? 'Không biển số', style: AppText.numeric(17)),
                    const SizedBox(height: 2),
                    Text('${v.type.label} · ${v.brand} · ${v.color}', style: AppText.bodySecondary),
                  ],
                ),
              ),
              const SizedBox(width: AppSpace.s2),
              StatusChip(label: v.status.label, tone: v.status.tone),
            ],
          ),
          const SizedBox(height: AppSpace.s3),
          const Divider(),
          const SizedBox(height: AppSpace.s3),
          switch (v.status) {
            VehicleStatus.approved => _Line(
              icon: AppIcons.card,
              text: 'Thẻ gửi xe ',
              strong: v.cardNumber ?? '—',
            ),
            VehicleStatus.pending => Row(
              children: [
                Expanded(
                  child: _Line(icon: AppIcons.clock, text: 'Gửi ngày ', strong: Fmt.date(v.registeredAt)),
                ),
                TextButton(onPressed: () => _withdraw(context), child: const Text('Rút đăng ký')),
              ],
            ),
            VehicleStatus.rejected => Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  padding: const EdgeInsets.all(AppSpace.s3),
                  decoration: BoxDecoration(color: StatusTone.error.bg, borderRadius: AppRadius.controlAll),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(AppIcons.alert, size: 18, color: StatusTone.error.fg),
                      const SizedBox(width: AppSpace.s2),
                      Expanded(
                        child: Text(
                          v.rejectReason ?? 'Đăng ký không được duyệt.',
                          style: AppText.bodySecondary.copyWith(color: StatusTone.error.fg),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpace.s1),
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    TextButton(
                      onPressed: () => _withdraw(context),
                      style: TextButton.styleFrom(foregroundColor: AppColors.textSecondary),
                      child: const Text('Xóa'),
                    ),
                    TextButton(
                      onPressed: () => _register(context, from: v),
                      child: const Text('Đăng ký lại'),
                    ),
                  ],
                ),
              ],
            ),
          },
        ],
      ),
    );
  }
}

class _Line extends StatelessWidget {
  const _Line({required this.icon, required this.text, required this.strong});

  final IconData icon;
  final String text;
  final String strong;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Icon(icon, size: 18, color: AppColors.textSecondary),
      const SizedBox(width: AppSpace.s2),
      Text(text, style: AppText.bodySecondary),
      Text(strong, style: AppText.numeric(14)),
    ],
  );
}

class _RegisterVehicleSheet extends StatefulWidget {
  const _RegisterVehicleSheet({this.from});

  final Vehicle? from;

  @override
  State<_RegisterVehicleSheet> createState() => _RegisterVehicleSheetState();
}

class _RegisterVehicleSheetState extends State<_RegisterVehicleSheet> {
  final _formKey = GlobalKey<FormState>();
  late final _plate = TextEditingController(text: widget.from?.plate);
  late final _brand = TextEditingController(text: widget.from?.brand);
  late final _color = TextEditingController(text: widget.from?.color);
  late var _type = widget.from?.type ?? VehicleType.motorbike;

  @override
  void dispose() {
    _plate.dispose();
    _brand.dispose();
    _color.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    DemoStore.addVehicle(
      type: _type,
      plate: _type.needsPlate ? _plate.text.trim().toUpperCase() : null,
      brand: _brand.text.trim(),
      color: _color.text.trim(),
    );
    Navigator.of(context).pop(true);
  }

  static String? _required(String? v, String name) =>
      (v == null || v.trim().isEmpty) ? 'Vui lòng nhập $name' : null;

  @override
  Widget build(BuildContext context) {
    return FormSheet(
      formKey: _formKey,
      title: widget.from == null ? 'Đăng ký xe' : 'Đăng ký lại xe',
      subtitle: 'Sau khi được duyệt, lễ tân sẽ báo bạn nhận thẻ gửi xe.',
      submitLabel: 'Gửi đăng ký',
      onSubmit: _submit,
      children: [
        LabeledField(
          label: 'Loại xe',
          required: true,
          child: Wrap(
            spacing: AppSpace.s2,
            runSpacing: AppSpace.s2,
            children: [
              for (final t in VehicleType.values)
                ChoiceChip(
                  avatar: Icon(
                    vehicleIcon(t),
                    size: 18,
                    color: t == _type ? AppColors.ivory : AppColors.walnut,
                  ),
                  label: Text(t.label),
                  selected: t == _type,
                  onSelected: (_) => setState(() => _type = t),
                ),
            ],
          ),
        ),
        AnimatedSize(
          duration: AppMotion.base,
          curve: AppMotion.standard,
          alignment: Alignment.topCenter,
          child: _type.needsPlate
              ? Padding(
                  padding: const EdgeInsets.only(top: AppSpace.s4),
                  child: LabeledField(
                    label: 'Biển số',
                    required: true,
                    child: TextFormField(
                      controller: _plate,
                      textCapitalization: TextCapitalization.characters,
                      style: AppText.numeric(15, weight: FontWeight.w500),
                      decoration: const InputDecoration(hintText: 'VD: 59X3-214.67'),
                      validator: (v) {
                        final s = (v ?? '').replaceAll(RegExp(r'[\s.\-]'), '');
                        if (s.isEmpty) return 'Vui lòng nhập biển số';
                        if (s.length < 6) return 'Biển số chưa đúng';
                        return null;
                      },
                    ),
                  ),
                )
              : const SizedBox(width: double.infinity),
        ),
        formGap,
        LabeledField(
          label: 'Hãng, dòng xe',
          required: true,
          child: TextFormField(
            controller: _brand,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(hintText: 'VD: Honda Vision'),
            validator: (v) => _required(v, 'hãng xe'),
          ),
        ),
        formGap,
        LabeledField(
          label: 'Màu xe',
          required: true,
          child: TextFormField(
            controller: _color,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(hintText: 'VD: Đỏ đô'),
            validator: (v) => _required(v, 'màu xe'),
            textInputAction: TextInputAction.done,
            onFieldSubmitted: (_) => _submit(),
          ),
        ),
      ],
    );
  }
}
