import 'dart:io';

import 'package:flutter/material.dart';

import '../../core/app_store.dart';
import '../../core/config.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/bottom_action_bar.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/status_chip.dart';

class RequestDetailScreen extends StatelessWidget {
  const RequestDetailScreen({super.key, required this.code});

  final String code;

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: AppStore.requests,
      builder: (context, list, _) {
        final r = list.firstWhere((x) => x.code == code);
        return Scaffold(
          appBar: AppBar(title: Text('Phản ánh ${r.code}', style: AppText.h2)),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
            children: [
              _Summary(request: r),
              const SizedBox(height: AppSpace.s6),
              const Overline('Tiến độ xử lý'),
              const SizedBox(height: AppSpace.s3),
              SectionCard(child: _Timeline(request: r)),
              if (r.status == RequestStatus.done) ...[
                const SizedBox(height: AppSpace.s6),
                const Overline('Đánh giá'),
                const SizedBox(height: AppSpace.s3),
                _Rating(request: r),
              ],
            ],
          ),
          bottomNavigationBar: r.status == RequestStatus.newly
              ? BottomActionBar(
                  child: OutlinedButton(
                    onPressed: () => _confirmCancel(context, r),
                    style: OutlinedButton.styleFrom(foregroundColor: AppColors.error),
                    child: const Text('Hủy phản ánh'),
                  ),
                )
              : null,
        );
      },
    );
  }

  Future<void> _confirmCancel(BuildContext context, MaintenanceRequest r) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Hủy phản ánh?', style: AppText.h2),
        content: Text('Phản ánh "${r.title}" sẽ không được xử lý nữa.', style: AppText.body),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Giữ lại')),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style: FilledButton.styleFrom(backgroundColor: AppColors.error, minimumSize: const Size(64, 40)),
            child: const Text('Hủy phản ánh'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    AppStore.updateRequest(
      r.copyWith(
        history: [...r.history, RequestEvent(RequestStatus.cancelled, DateTime.now(), 'Cư dân đã hủy')],
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({required this.request});

  final MaintenanceRequest request;

  @override
  Widget build(BuildContext context) {
    final r = request;
    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Overline(r.category.label)),
              StatusChip(label: r.status.label, tone: r.status.tone),
            ],
          ),
          const SizedBox(height: AppSpace.s3),
          Text(r.title, style: AppText.h2),
          const SizedBox(height: AppSpace.s2),
          Text(r.description, style: AppText.body.copyWith(color: AppColors.walnut)),
          if (r.imagePaths.isNotEmpty) ...[
            const SizedBox(height: AppSpace.s4),
            SizedBox(
              height: 72,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: r.imagePaths.length,
                separatorBuilder: (_, _) => const SizedBox(width: AppSpace.s2),
                itemBuilder: (_, i) {
                  final src = r.imagePaths[i];
                  final isRemote = src.startsWith('/uploads/') || src.startsWith('http');
                  final url = src.startsWith('http') ? src : '${AppConfig.apiBaseUrl}$src';
                  return ClipRRect(
                    borderRadius: AppRadius.controlAll,
                    child: isRemote
                        ? Image.network(url, width: 72, height: 72, fit: BoxFit.cover,
                            errorBuilder: (_, _, _) => const Icon(Icons.broken_image_outlined, size: 32))
                        : Image.file(File(src), width: 72, height: 72, fit: BoxFit.cover),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: AppSpace.s4),
          const Divider(),
          const SizedBox(height: AppSpace.s3),
          _Meta(label: 'Gửi lúc', value: '${Fmt.time(r.createdAt)} · ${Fmt.date(r.createdAt)}'),
          _Meta(label: 'Phụ trách', value: r.assignee ?? 'Chưa phân công'),
        ],
      ),
    );
  }
}

class _Meta extends StatelessWidget {
  const _Meta({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: AppSpace.s1),
    child: Row(
      children: [
        Expanded(child: Text(label, style: AppText.bodySecondary)),
        Text(value, style: AppText.numeric(14, weight: FontWeight.w500)),
      ],
    ),
  );
}

/// Timeline dọc: chấm espresso cho mốc đã qua, vòng gold cho mốc hiện tại,
/// chấm rỗng viền sand cho các bước chưa tới.
class _Timeline extends StatelessWidget {
  const _Timeline({required this.request});

  final MaintenanceRequest request;

  static const _flow = [
    RequestStatus.newly,
    RequestStatus.assigned,
    RequestStatus.inProgress,
    RequestStatus.done,
  ];

  @override
  Widget build(BuildContext context) {
    final events = request.history;
    final pending = request.status == RequestStatus.cancelled
        ? const <RequestStatus>[]
        : _flow.skip(_flow.indexOf(request.status) + 1).toList();

    final rows = <Widget>[];
    for (var i = 0; i < events.length; i++) {
      final e = events[i];
      final isCurrent = i == events.length - 1;
      rows.add(
        _TimelineRow(
          dot: isCurrent ? _Dot.current : _Dot.done,
          title: e.status.label,
          time: '${Fmt.time(e.at)} · ${Fmt.date(e.at)}',
          note: e.note,
          isLast: i == events.length - 1 && pending.isEmpty,
          emphasize: isCurrent,
        ),
      );
    }
    for (var i = 0; i < pending.length; i++) {
      rows.add(_TimelineRow(dot: _Dot.pending, title: pending[i].label, isLast: i == pending.length - 1));
    }
    return Column(children: rows);
  }
}

enum _Dot { done, current, pending }

class _TimelineRow extends StatelessWidget {
  const _TimelineRow({
    required this.dot,
    required this.title,
    required this.isLast,
    this.time,
    this.note,
    this.emphasize = false,
  });

  final _Dot dot;
  final String title;
  final String? time;
  final String? note;
  final bool isLast;
  final bool emphasize;

  @override
  Widget build(BuildContext context) {
    final Widget marker = switch (dot) {
      _Dot.done => Container(
        width: 10,
        height: 10,
        decoration: const BoxDecoration(color: AppColors.espresso, shape: BoxShape.circle),
      ),
      _Dot.current => Container(
        width: 14,
        height: 14,
        decoration: BoxDecoration(
          color: AppColors.white,
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.gold, width: 3),
        ),
      ),
      _Dot.pending => Container(
        width: 10,
        height: 10,
        decoration: BoxDecoration(
          color: AppColors.white,
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.sand, width: 1.5),
        ),
      ),
    };

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 20,
            child: Column(
              children: [
                const SizedBox(height: 4),
                SizedBox(height: 14, child: Center(child: marker)),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 1.5,
                      color: dot == _Dot.pending ? AppColors.sand : AppColors.walnut.withValues(alpha: 0.4),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: AppSpace.s3),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(bottom: isLast ? 0 : AppSpace.s4),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: dot == _Dot.pending
                        ? AppText.body.copyWith(color: AppColors.textSecondary)
                        : AppText.h3.copyWith(color: emphasize ? AppColors.espresso : AppColors.walnut),
                  ),
                  if (time != null) ...[const SizedBox(height: 2), Text(time!, style: AppText.caption)],
                  if (note != null) ...[
                    const SizedBox(height: AppSpace.s1),
                    Text(note!, style: AppText.bodySecondary),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Rating extends StatefulWidget {
  const _Rating({required this.request});

  final MaintenanceRequest request;

  @override
  State<_Rating> createState() => _RatingState();
}

class _RatingState extends State<_Rating> {
  int _stars = 0;

  @override
  Widget build(BuildContext context) {
    final rated = widget.request.rating;
    final value = rated ?? _stars;
    return SectionCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            rated != null ? 'Cảm ơn bạn đã đánh giá.' : 'Bạn hài lòng với việc xử lý chứ?',
            style: AppText.body,
          ),
          const SizedBox(height: AppSpace.s2),
          Row(
            children: [
              for (var i = 1; i <= 5; i++)
                IconButton(
                  tooltip: '$i sao',
                  onPressed: rated != null ? null : () => setState(() => _stars = i),
                  icon: Icon(AppIcons.star, size: 28, color: i <= value ? AppColors.gold : AppColors.placeholder),
                ),
            ],
          ),
          if (rated == null) ...[
            const SizedBox(height: AppSpace.s2),
            FilledButton(
              onPressed: _stars == 0
                  ? null
                  : () => AppStore.updateRequest(widget.request.copyWith(rating: _stars)),
              child: const Text('Gửi đánh giá'),
            ),
          ],
        ],
      ),
    );
  }
}
