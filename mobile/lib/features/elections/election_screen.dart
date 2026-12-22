import 'dart:async';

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
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';

class ElectionScreen extends StatefulWidget {
  const ElectionScreen({super.key});

  @override
  State<ElectionScreen> createState() => _ElectionScreenState();
}

class _ElectionScreenState extends State<ElectionScreen> {
  final _selected = <String>{};
  Timer? _liveFeed;
  int _feedSeq = 0;

  Election get e => DemoStore.election;

  @override
  void initState() {
    super.initState();
    // Giả lập phiếu của các căn khác đổ về realtime. TODO: SUBSCRIBE /topic/elections/{id}.
    _liveFeed = Timer.periodic(const Duration(seconds: 4), (_) {
      if (e.statusAt(DateTime.now()) == ElectionStatus.open) {
        DemoStore.simulateIncomingBallot(_feedSeq++);
      }
    });
  }

  @override
  void dispose() {
    _liveFeed?.cancel();
    super.dispose();
  }

  void _toggle(String id) {
    setState(() {
      if (_selected.contains(id)) {
        _selected.remove(id);
      } else if (_selected.length < e.seats) {
        _selected.add(id);
      } else {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(SnackBar(content: Text('Chỉ được chọn tối đa ${e.seats} ứng viên.')));
      }
    });
  }

  Future<void> _submit() async {
    final names = e.candidates.where((c) => _selected.contains(c.id)).map((c) => c.name).toList();
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Xác nhận phiếu bầu', style: AppText.h2),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Căn A-05.03 bầu cho:', style: AppText.bodySecondary),
            const SizedBox(height: AppSpace.s2),
            for (final n in names)
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Row(
                  children: [
                    const Icon(AppIcons.check, size: 16, color: AppColors.sage),
                    const SizedBox(width: AppSpace.s2),
                    Text(n, style: AppText.body),
                  ],
                ),
              ),
            const SizedBox(height: AppSpace.s3),
            Text('Phiếu đã gửi không thể thay đổi.', style: AppText.caption),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Xem lại')),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style: FilledButton.styleFrom(minimumSize: const Size(64, 40)),
            child: const Text('Gửi phiếu'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    DemoStore.vote(Set.of(_selected)); // TODO: POST /api/elections/{id}/vote
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.myBallot,
      builder: (context, ballot, _) {
        final status = e.statusAt(DateTime.now());
        final showResults = ballot != null || status == ElectionStatus.closed;
        return Scaffold(
          appBar: AppBar(title: Text('Bầu cử', style: AppText.h2)),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
            children: [
              _Header(election: e, status: status, voted: ballot != null),
              const SizedBox(height: AppSpace.s6),
              if (showResults)
                _Results(election: e, myBallot: ballot ?? const {})
              else ...[
                Row(
                  children: [
                    const Expanded(child: Overline('Ứng viên')),
                    Text(
                      'Đã chọn ${_selected.length}/${e.seats}',
                      style: AppText.numeric(13, weight: FontWeight.w500, color: AppColors.walnut),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpace.s3),
                for (var i = 0; i < e.candidates.length; i++)
                  Padding(
                    padding: const EdgeInsets.only(bottom: AppSpace.s3),
                    child: StaggerIn(
                      index: i,
                      child: _CandidateCard(
                        candidate: e.candidates[i],
                        selected: _selected.contains(e.candidates[i].id),
                        onToggle: () => _toggle(e.candidates[i].id),
                      ),
                    ),
                  ),
              ],
            ],
          ),
          bottomNavigationBar: showResults || status != ElectionStatus.open
              ? null
              : BottomActionBar(
                  child: FilledButton(
                    onPressed: _selected.isEmpty ? null : _submit,
                    child: Text(
                      _selected.isEmpty
                          ? 'Chọn ứng viên để bỏ phiếu'
                          : 'Gửi phiếu (${_selected.length}/${e.seats})',
                    ),
                  ),
                ),
        );
      },
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.election, required this.status, required this.voted});

  final Election election;
  final ElectionStatus status;
  final bool voted;

  @override
  Widget build(BuildContext context) {
    final e = election;
    final (label, tone) = switch (status) {
      ElectionStatus.draft => ('Sắp mở', StatusTone.neutral),
      ElectionStatus.open => (
        voted ? 'Bạn đã bỏ phiếu' : 'Đang mở phiếu',
        voted ? StatusTone.success : StatusTone.info,
      ),
      ElectionStatus.closed => ('Đã đóng', StatusTone.neutral),
    };

    return SectionCard(
      padding: const EdgeInsets.all(AppSpace.s4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Overline('Tối đa ${e.seats} ghế')),
              StatusChip(label: label, tone: tone),
            ],
          ),
          const SizedBox(height: AppSpace.s3),
          Text(e.title, style: AppText.h1),
          const SizedBox(height: AppSpace.s2),
          Text(e.description, style: AppText.bodySecondary),
          if (status == ElectionStatus.open) ...[
            const SizedBox(height: AppSpace.s4),
            const Divider(),
            const SizedBox(height: AppSpace.s4),
            Row(
              children: [
                const Icon(AppIcons.timer, size: 16, color: AppColors.walnut),
                const SizedBox(width: 6),
                Text('Đóng phiếu sau', style: AppText.caption.copyWith(color: AppColors.walnut)),
              ],
            ),
            const SizedBox(height: AppSpace.s2),
            _Countdown(until: e.endAt),
            const SizedBox(height: AppSpace.s2),
            Text('Hạn chót ${Fmt.time(e.endAt)} · ${Fmt.date(e.endAt)}', style: AppText.caption),
          ],
          const SizedBox(height: AppSpace.s4),
          _Turnout(),
        ],
      ),
    );
  }
}

/// Đồng hồ đếm ngược: 4 ô số serif ngày / giờ / phút / giây.
class _Countdown extends StatefulWidget {
  const _Countdown({required this.until});

  final DateTime until;

  @override
  State<_Countdown> createState() => _CountdownState();
}

class _CountdownState extends State<_Countdown> {
  late Timer _t;

  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    _t.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    var left = widget.until.difference(DateTime.now());
    if (left.isNegative) left = Duration.zero;
    final parts = [
      (left.inDays, 'ngày'),
      (left.inHours % 24, 'giờ'),
      (left.inMinutes % 60, 'phút'),
      (left.inSeconds % 60, 'giây'),
    ];
    return Row(
      children: [
        for (var i = 0; i < parts.length; i++) ...[
          if (i > 0) const SizedBox(width: AppSpace.s2),
          Expanded(
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: AppSpace.s2),
              decoration: const BoxDecoration(color: AppColors.linen, borderRadius: AppRadius.controlAll),
              child: Column(
                children: [
                  Text(parts[i].$1.toString().padLeft(2, '0'), style: AppText.figure(24)),
                  Text(parts[i].$2, style: AppText.caption.copyWith(fontSize: 11)),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _Turnout extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.totalBallots,
      builder: (context, total, _) {
        final ratio = total / DemoStore.totalApartments;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: Text('Căn hộ đã bỏ phiếu', style: AppText.bodySecondary)),
                Text(
                  '$total/${DemoStore.totalApartments} · ${(ratio * 100).round()}%',
                  style: AppText.numeric(14, weight: FontWeight.w500),
                ),
              ],
            ),
            const SizedBox(height: AppSpace.s2),
            _Bar(value: ratio, height: 6, color: AppColors.sage),
          ],
        );
      },
    );
  }
}

class _CandidateCard extends StatefulWidget {
  const _CandidateCard({required this.candidate, required this.selected, required this.onToggle});

  final Candidate candidate;
  final bool selected;
  final VoidCallback onToggle;

  @override
  State<_CandidateCard> createState() => _CandidateCardState();
}

class _CandidateCardState extends State<_CandidateCard> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final c = widget.candidate;
    return AnimatedContainer(
      duration: AppMotion.base,
      curve: AppMotion.standard,
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: AppRadius.cardAll,
        border: Border.all(
          color: widget.selected ? AppColors.gold : AppColors.sand,
          width: widget.selected ? 1.5 : 1,
        ),
        boxShadow: widget.selected ? AppShadows.level2 : AppShadows.level1,
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: AppRadius.cardAll,
          onTap: widget.onToggle,
          child: Padding(
            padding: const EdgeInsets.all(AppSpace.s4),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: AppColors.linen,
                  child: Text(c.initials, style: AppText.h1.copyWith(fontSize: 18, color: AppColors.walnut)),
                ),
                const SizedBox(width: AppSpace.s3),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(c.name, style: AppText.h1.copyWith(fontSize: 18)),
                      const SizedBox(height: 2),
                      Text(
                        'Căn ${c.apartment}',
                        style: AppText.numeric(13, weight: FontWeight.w500, color: AppColors.goldDeep),
                      ),
                      const SizedBox(height: AppSpace.s2),
                      AnimatedSize(
                        duration: AppMotion.base,
                        curve: AppMotion.standard,
                        alignment: Alignment.topLeft,
                        child: Text(
                          c.bio,
                          style: AppText.bodySecondary,
                          maxLines: _expanded ? null : 2,
                          overflow: _expanded ? TextOverflow.visible : TextOverflow.ellipsis,
                        ),
                      ),
                      GestureDetector(
                        onTap: () => setState(() => _expanded = !_expanded),
                        child: Padding(
                          padding: const EdgeInsets.only(top: AppSpace.s1),
                          child: Text(
                            _expanded ? 'Thu gọn' : 'Xem thêm',
                            style: AppText.caption.copyWith(
                              color: AppColors.goldDeep,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Transform.scale(
                  scale: 1.3,
                  child: Checkbox(value: widget.selected, onChanged: (_) => widget.onToggle()),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Results extends StatelessWidget {
  const _Results({required this.election, required this.myBallot});

  final Election election;
  final Set<String> myBallot;

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.votes,
      builder: (context, votes, _) {
        final sorted = [...election.candidates]
          ..sort((a, b) => (votes[b.id] ?? 0).compareTo(votes[a.id] ?? 0));
        final maxVotes = votes.values.fold<int>(1, (m, v) => v > m ? v : m);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                const _LiveDot(),
                const SizedBox(width: AppSpace.s2),
                const Expanded(child: Overline('Kết quả trực tiếp')),
                Text('Top ${election.seats} trúng cử', style: AppText.caption),
              ],
            ),
            const SizedBox(height: AppSpace.s3),
            SectionCard(
              child: Column(
                children: [
                  for (var i = 0; i < sorted.length; i++) ...[
                    if (i > 0) const SizedBox(height: AppSpace.s4),
                    _ResultRow(
                      rank: i + 1,
                      candidate: sorted[i],
                      votes: votes[sorted[i].id] ?? 0,
                      ratio: (votes[sorted[i].id] ?? 0) / maxVotes,
                      leading: i < election.seats,
                      mine: myBallot.contains(sorted[i].id),
                    ),
                  ],
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}

class _ResultRow extends StatelessWidget {
  const _ResultRow({
    required this.rank,
    required this.candidate,
    required this.votes,
    required this.ratio,
    required this.leading,
    required this.mine,
  });

  final int rank;
  final Candidate candidate;
  final int votes;
  final double ratio;
  final bool leading;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            SizedBox(
              width: 22,
              child: Text(
                '$rank',
                style: AppText.figure(16, color: leading ? AppColors.goldDeep : AppColors.textSecondary),
              ),
            ),
            Expanded(
              child: Row(
                children: [
                  Flexible(
                    child: Text(
                      candidate.name,
                      style: AppText.h3.copyWith(color: leading ? AppColors.espresso : AppColors.walnut),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (mine) ...[
                    const SizedBox(width: 6),
                    const Tooltip(
                      message: 'Bạn đã chọn',
                      child: Icon(AppIcons.checkCircle, size: 16, color: AppColors.sage),
                    ),
                  ],
                ],
              ),
            ),
            _FlipNumber(value: votes),
            Text(' phiếu', style: AppText.caption),
          ],
        ),
        const SizedBox(height: AppSpace.s2),
        Padding(
          padding: const EdgeInsets.only(left: 22),
          child: _Bar(value: ratio, color: leading ? AppColors.gold : AppColors.sand),
        ),
      ],
    );
  }
}

/// Thanh ngang: nền linen, phần đặc co giãn mượt 400ms.
class _Bar extends StatelessWidget {
  const _Bar({required this.value, required this.color, this.height = 8});

  final double value;
  final Color color;
  final double height;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(height / 2),
      child: SizedBox(
        height: height,
        child: Stack(
          children: [
            const Positioned.fill(child: ColoredBox(color: AppColors.linen)),
            TweenAnimationBuilder<double>(
              tween: Tween(end: value.clamp(0, 1)),
              duration: const Duration(milliseconds: 400),
              curve: AppMotion.standard,
              builder: (context, v, _) => FractionallySizedBox(
                widthFactor: v,
                heightFactor: 1,
                child: ColoredBox(color: color),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Số phiếu đổi với hiệu ứng lật nhẹ (số cũ trượt lên, số mới vào từ dưới).
class _FlipNumber extends StatelessWidget {
  const _FlipNumber({required this.value});

  final int value;

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 300),
      switchInCurve: AppMotion.standard,
      switchOutCurve: AppMotion.exitCurve,
      transitionBuilder: (child, anim) {
        final incoming = child.key == ValueKey(value);
        final offset = Tween<Offset>(begin: Offset(0, incoming ? 0.6 : -0.6), end: Offset.zero).animate(anim);
        return ClipRect(
          child: SlideTransition(
            position: offset,
            child: FadeTransition(opacity: anim, child: child),
          ),
        );
      },
      child: Text('$value', key: ValueKey(value), style: AppText.numeric(15)),
    );
  }
}

/// Chấm gold nhịp nhẹ báo dữ liệu đang cập nhật trực tiếp.
class _LiveDot extends StatefulWidget {
  const _LiveDot();

  @override
  State<_LiveDot> createState() => _LiveDotState();
}

class _LiveDotState extends State<_LiveDot> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1200),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: Tween(begin: 0.35, end: 1.0).animate(_c),
      child: Container(
        width: 8,
        height: 8,
        decoration: const BoxDecoration(color: AppColors.gold, shape: BoxShape.circle),
      ),
    );
  }
}
