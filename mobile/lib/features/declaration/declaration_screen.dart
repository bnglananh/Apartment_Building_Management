import 'package:flutter/material.dart';

import '../../core/demo_data.dart';
import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/bottom_action_bar.dart';
import '../../widgets/form_sheet.dart';
import '../../widgets/icon_box.dart';
import '../../widgets/labeled_field.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';

/// Kê khai nhân khẩu theo đợt: lấy sẵn hồ sơ hộ, sửa / thêm / bớt rồi gửi ban quản lý duyệt.
class DeclarationScreen extends StatefulWidget {
  const DeclarationScreen({super.key});

  @override
  State<DeclarationScreen> createState() => _DeclarationScreenState();
}

class _DeclarationScreenState extends State<DeclarationScreen> {
  final _members = [...DemoStore.household];
  final _phone = TextEditingController(text: DemoData.profile.phone);
  final _note = TextEditingController();
  final _phoneKey = GlobalKey<FormFieldState<String>>();
  int _removed = 0;

  DeclarationCampaign get _campaign => DemoStore.declarationCampaign;

  @override
  void dispose() {
    _phone.dispose();
    _note.dispose();
    super.dispose();
  }

  int get _changes => _removed + _members.where((m) => m.change != MemberChange.none).length;

  Future<void> _edit([HouseholdMember? member]) async {
    final result = await showFormSheet<HouseholdMember>(
      context,
      builder: (_) => _MemberSheet(member: member),
    );
    if (result == null) return;
    setState(() {
      final i = member == null ? -1 : _members.indexWhere((m) => m.id == member.id);
      i < 0 ? _members.add(result) : _members[i] = result;
    });
  }

  Future<void> _remove(HouseholdMember m) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Bỏ thành viên?'),
        content: Text('${m.fullName} sẽ được ghi nhận là không còn cư trú tại căn hộ.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ lại')),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            child: const Text('Bỏ'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    setState(() {
      _members.removeWhere((x) => x.id == m.id);
      if (m.change != MemberChange.added) _removed++;
    });
  }

  Future<void> _submit() async {
    if (!_phoneKey.currentState!.validate()) return;
    final missingId = _members.where((m) => m.ageAt(DateTime.now()) >= 14 && (m.idNumber ?? '').isEmpty);
    if (missingId.isNotEmpty) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('${missingId.first.fullName} từ 14 tuổi, cần bổ sung số CCCD.')));
      return;
    }
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Gửi bản kê khai?'),
        content: Text(
          '${_members.length} thành viên'
          '${_changes == 0 ? ', không thay đổi so với kỳ trước' : ', $_changes thay đổi so với kỳ trước'}. '
          'Sau khi gửi, bạn không sửa được cho đến khi ban quản lý phản hồi.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Xem lại')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Gửi')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    DemoStore.submitDeclaration(
      List.of(_members),
      _phone.text.trim(),
      _note.text.trim().isEmpty ? null : _note.text.trim(),
    );
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(const SnackBar(content: Text('Đã gửi bản kê khai. Ban quản lý sẽ duyệt trong 3 ngày.')));
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.currentDeclaration,
      builder: (context, submitted, _) {
        final editable = submitted == null || submitted.status == DeclarationStatus.rejected;
        final open = _campaign.isOpenAt(DateTime.now());
        return Scaffold(
          appBar: AppBar(title: Text('Kê khai nhân khẩu', style: AppText.h2)),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s8),
            children: [
              _CampaignCard(campaign: _campaign, status: submitted?.status ?? DeclarationStatus.draft),
              const SizedBox(height: AppSpace.s6),
              if (editable && open) ..._editor() else if (submitted != null) ..._readOnly(submitted),
              const SizedBox(height: AppSpace.s6),
              const _History(),
            ],
          ),
          bottomNavigationBar: editable && open
              ? BottomActionBar(
                  child: FilledButton.icon(
                    onPressed: _submit,
                    icon: const Icon(AppIcons.send, size: 18),
                    label: const Text('Gửi kê khai'),
                  ),
                )
              : null,
        );
      },
    );
  }

  List<Widget> _editor() => [
    Row(
      children: [
        Expanded(child: Overline('Thành viên đang cư trú · ${_members.length}')),
        if (_changes > 0)
          Text('$_changes thay đổi', style: AppText.caption.copyWith(color: AppColors.goldDeep)),
      ],
    ),
    const SizedBox(height: AppSpace.s3),
    for (var i = 0; i < _members.length; i++)
      Padding(
        padding: const EdgeInsets.only(bottom: AppSpace.s3),
        child: StaggerIn(
          index: i,
          child: _MemberCard(
            key: ValueKey(_members[i].id),
            member: _members[i],
            onTap: () => _edit(_members[i]),
            onRemove: _members[i].relation == Relation.owner ? null : () => _remove(_members[i]),
          ),
        ),
      ),
    OutlinedButton.icon(
      onPressed: () => _edit(),
      icon: const Icon(AppIcons.add, size: 18),
      label: const Text('Thêm thành viên'),
    ),
    const SizedBox(height: AppSpace.s6),
    const Overline('Liên hệ'),
    const SizedBox(height: AppSpace.s3),
    LabeledField(
      label: 'Số điện thoại chủ hộ',
      required: true,
      child: TextFormField(
        key: _phoneKey,
        controller: _phone,
        keyboardType: TextInputType.phone,
        decoration: const InputDecoration(prefixIcon: Icon(AppIcons.phone, size: 20)),
        validator: (v) {
          final d = (v ?? '').replaceAll(RegExp(r'\D'), '');
          return d.length < 10 || d.length > 11 ? 'Số điện thoại chưa đúng' : null;
        },
      ),
    ),
    formGap,
    LabeledField(
      label: 'Ghi chú cho ban quản lý',
      child: TextField(
        controller: _note,
        maxLines: 3,
        minLines: 2,
        textCapitalization: TextCapitalization.sentences,
        decoration: const InputDecoration(hintText: 'VD: Bé Khang đi học xa từ tháng 9'),
      ),
    ),
  ];

  List<Widget> _readOnly(DeclarationSubmission d) => [
    Container(
      padding: const EdgeInsets.all(AppSpace.s4),
      decoration: BoxDecoration(color: d.status.tone.bg, borderRadius: AppRadius.cardAll),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            d.status == DeclarationStatus.approved ? AppIcons.approved : AppIcons.clock,
            color: d.status.tone.fg,
            size: 22,
          ),
          const SizedBox(width: AppSpace.s3),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  d.status == DeclarationStatus.submitted ? 'Đã gửi, đang chờ duyệt' : d.status.label,
                  style: AppText.h3.copyWith(color: d.status.tone.fg),
                ),
                const SizedBox(height: 2),
                Text(
                  d.reviewNote ?? 'Gửi lúc ${Fmt.time(d.submittedAt)} · ${Fmt.date(d.submittedAt)}',
                  style: AppText.bodySecondary,
                ),
              ],
            ),
          ),
        ],
      ),
    ),
    const SizedBox(height: AppSpace.s6),
    Overline('Thành viên đã kê khai · ${d.members.length}'),
    const SizedBox(height: AppSpace.s3),
    for (final m in d.members)
      Padding(
        padding: const EdgeInsets.only(bottom: AppSpace.s3),
        child: _MemberCard(member: m),
      ),
    if (d.note != null) ...[
      const SizedBox(height: AppSpace.s2),
      Text('Ghi chú: ${d.note}', style: AppText.bodySecondary),
    ],
  ];
}

class _CampaignCard extends StatelessWidget {
  const _CampaignCard({required this.campaign, required this.status});

  final DeclarationCampaign campaign;
  final DeclarationStatus status;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final lastDay = campaign.openTo.subtract(const Duration(days: 1));
    final daysLeft = campaign.openTo.difference(now).inDays;
    final open = campaign.isOpenAt(now);
    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Expanded(child: Overline('Đợt kê khai')),
              StatusChip(label: status.label, tone: status.tone),
            ],
          ),
          const SizedBox(height: AppSpace.s2),
          Text(campaign.title, style: AppText.h1.copyWith(fontSize: 20)),
          const SizedBox(height: AppSpace.s2),
          Text(campaign.description, style: AppText.bodySecondary),
          const SizedBox(height: AppSpace.s4),
          const Divider(),
          const SizedBox(height: AppSpace.s3),
          Row(
            children: [
              const Icon(AppIcons.calendar, size: 18, color: AppColors.textSecondary),
              const SizedBox(width: AppSpace.s2),
              Text(
                '${Fmt.date(campaign.openFrom)} – ${Fmt.date(lastDay)}',
                style: AppText.numeric(14, weight: FontWeight.w500),
              ),
              const Spacer(),
              Text(
                open ? 'Còn $daysLeft ngày' : 'Đã kết thúc',
                style: AppText.caption.copyWith(color: open && daysLeft < 7 ? StatusTone.warning.fg : null),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MemberCard extends StatelessWidget {
  const _MemberCard({super.key, required this.member, this.onTap, this.onRemove});

  final HouseholdMember member;
  final VoidCallback? onTap;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final m = member;
    final age = m.ageAt(DateTime.now());
    final needsId = age >= 14 && (m.idNumber ?? '').isEmpty;
    return SectionCard(
      onTap: onTap,
      padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s3, AppSpace.s1, AppSpace.s3),
      child: Row(
        children: [
          IconBox(m.relation == Relation.owner ? AppIcons.household : AppIcons.user, size: 40),
          const SizedBox(width: AppSpace.s3),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: AppSpace.s2,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(m.fullName, style: AppText.h3),
                    if (m.change == MemberChange.added) const StatusChip(label: 'Mới', tone: StatusTone.info),
                    if (m.change == MemberChange.edited)
                      const StatusChip(label: 'Đã sửa', tone: StatusTone.warning),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  '${m.relation.label} · ${Fmt.date(m.birthDate)} · $age tuổi',
                  style: AppText.bodySecondary.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                ),
                Text(
                  needsId ? 'Thiếu số CCCD' : (m.idNumber != null ? 'CCCD ${m.idNumber}' : 'Dưới 14 tuổi'),
                  style: AppText.caption.copyWith(
                    color: needsId ? AppColors.error : null,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
          ),
          if (onRemove != null)
            IconButton(
              tooltip: 'Bỏ thành viên',
              onPressed: onRemove,
              icon: const Icon(AppIcons.removePerson, size: 20, color: AppColors.textSecondary),
            )
          else if (onTap != null)
            const Padding(
              padding: EdgeInsets.all(AppSpace.s3),
              child: Icon(AppIcons.edit, size: 18, color: AppColors.textSecondary),
            ),
        ],
      ),
    );
  }
}

class _History extends StatelessWidget {
  const _History();

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.declarationHistory,
      builder: (context, list, _) {
        if (list.isEmpty) return const SizedBox.shrink();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Overline('Các kỳ trước'),
            const SizedBox(height: AppSpace.s3),
            for (final d in list)
              SectionCard(
                child: Row(
                  children: [
                    const IconBox(AppIcons.history, size: 40),
                    const SizedBox(width: AppSpace.s3),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(d.period, style: AppText.h3),
                          Text(
                            '${d.members.length} thành viên · gửi ${Fmt.date(d.submittedAt)}',
                            style: AppText.bodySecondary,
                          ),
                        ],
                      ),
                    ),
                    StatusChip(label: d.status.label, tone: d.status.tone),
                  ],
                ),
              ),
          ],
        );
      },
    );
  }
}

class _MemberSheet extends StatefulWidget {
  const _MemberSheet({this.member});

  final HouseholdMember? member;

  @override
  State<_MemberSheet> createState() => _MemberSheetState();
}

class _MemberSheetState extends State<_MemberSheet> {
  final _formKey = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.member?.fullName);
  late final _idNumber = TextEditingController(text: widget.member?.idNumber);
  final _birthText = TextEditingController();
  late DateTime? _birth = widget.member?.birthDate;
  late Relation _relation = widget.member?.relation ?? Relation.child;

  bool get _isOwner => widget.member?.relation == Relation.owner;

  /// Từ 14 tuổi bắt buộc có CCCD.
  bool get _needsId {
    final b = _birth;
    if (b == null) return false;
    final now = DateTime.now();
    final birthdayPassed = now.month > b.month || (now.month == b.month && now.day >= b.day);
    return now.year - b.year - (birthdayPassed ? 0 : 1) >= 14;
  }

  @override
  void initState() {
    super.initState();
    if (_birth != null) _birthText.text = Fmt.date(_birth!);
  }

  @override
  void dispose() {
    _name.dispose();
    _idNumber.dispose();
    _birthText.dispose();
    super.dispose();
  }

  Future<void> _pickBirth() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _birth ?? DateTime(now.year - 20),
      firstDate: DateTime(1920),
      lastDate: now,
      initialDatePickerMode: DatePickerMode.year,
      helpText: 'Ngày sinh',
    );
    if (picked == null) return;
    setState(() {
      _birth = picked;
      _birthText.text = Fmt.date(picked);
    });
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    final old = widget.member;
    final id = _idNumber.text.trim();
    final updated = HouseholdMember(
      id: old?.id ?? 'new-${DateTime.now().microsecondsSinceEpoch}',
      fullName: _name.text.trim(),
      birthDate: _birth!,
      relation: _relation,
      idNumber: id.isEmpty ? null : id,
      change: old == null || old.change == MemberChange.added ? MemberChange.added : MemberChange.edited,
    );
    final unchanged =
        old != null &&
        old.fullName == updated.fullName &&
        old.birthDate == updated.birthDate &&
        old.relation == updated.relation &&
        old.idNumber == updated.idNumber;
    Navigator.of(context).pop(unchanged ? null : updated);
  }

  @override
  Widget build(BuildContext context) {
    return FormSheet(
      formKey: _formKey,
      title: widget.member == null ? 'Thêm thành viên' : 'Sửa thông tin',
      submitLabel: widget.member == null ? 'Thêm' : 'Lưu thay đổi',
      onSubmit: _save,
      children: [
        LabeledField(
          label: 'Họ và tên',
          required: true,
          child: TextFormField(
            controller: _name,
            textCapitalization: TextCapitalization.words,
            validator: (v) => (v ?? '').trim().isEmpty ? 'Vui lòng nhập họ tên' : null,
          ),
        ),
        formGap,
        LabeledField(
          label: 'Ngày sinh',
          required: true,
          child: TextFormField(
            controller: _birthText,
            readOnly: true,
            onTap: _pickBirth,
            decoration: const InputDecoration(
              prefixIcon: Icon(AppIcons.calendar, size: 20),
              hintText: 'Chọn ngày sinh',
            ),
            validator: (_) => _birth == null ? 'Vui lòng chọn ngày sinh' : null,
          ),
        ),
        formGap,
        LabeledField(
          label: 'Quan hệ với chủ hộ',
          required: true,
          child: Wrap(
            spacing: AppSpace.s2,
            runSpacing: AppSpace.s2,
            children: [
              for (final r in Relation.values)
                if (r != Relation.owner || _isOwner)
                  ChoiceChip(
                    label: Text(r.label),
                    selected: r == _relation,
                    onSelected: _isOwner ? null : (_) => setState(() => _relation = r),
                  ),
            ],
          ),
        ),
        formGap,
        LabeledField(
          label: 'Số CCCD',
          required: _needsId,
          child: TextFormField(
            controller: _idNumber,
            keyboardType: TextInputType.number,
            maxLength: 12,
            decoration: const InputDecoration(hintText: '12 chữ số', counterText: ''),
            validator: (v) {
              final s = (v ?? '').trim();
              if (s.isEmpty) return _needsId ? 'Từ 14 tuổi cần có số CCCD' : null;
              return RegExp(r'^\d{12}$').hasMatch(s) ? null : 'Cần đủ 12 chữ số';
            },
          ),
        ),
      ],
    );
  }
}
