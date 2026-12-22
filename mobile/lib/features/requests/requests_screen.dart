import 'package:flutter/material.dart';

import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/bottom_action_bar.dart';
import '../../widgets/empty_view.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';
import 'request_create_screen.dart';
import 'request_detail_screen.dart';

class RequestsScreen extends StatelessWidget {
  const RequestsScreen({super.key});

  void _create(BuildContext context) =>
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => const RequestCreateScreen()));

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Phản ánh', style: AppText.h2)),
      body: ValueListenableBuilder(
        valueListenable: DemoStore.requests,
        builder: (context, list, _) {
          if (list.isEmpty) {
            return EmptyView(
              icon: AppIcons.request,
              message: 'Chưa có phản ánh nào. Khi căn hộ gặp sự cố, hãy gửi cho ban quản lý tại đây.',
              actionLabel: 'Gửi phản ánh',
              onAction: () => _create(context),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
            itemCount: list.length,
            separatorBuilder: (_, _) => const SizedBox(height: AppSpace.s3),
            itemBuilder: (context, i) => StaggerIn(
              index: i,
              child: _RequestTile(request: list[i]),
            ),
          );
        },
      ),
      bottomNavigationBar: BottomActionBar(
        child: FilledButton.icon(
          onPressed: () => _create(context),
          icon: const Icon(AppIcons.add, size: 20),
          label: const Text('Gửi phản ánh mới'),
        ),
      ),
    );
  }
}

class _RequestTile extends StatelessWidget {
  const _RequestTile({required this.request});

  final MaintenanceRequest request;

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      onTap: () => Navigator.of(
        context,
      ).push(MaterialPageRoute(builder: (_) => RequestDetailScreen(code: request.code))),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                '${request.code} · ${Fmt.date(request.createdAt)}',
                style: AppText.caption.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
              ),
              const Spacer(),
              StatusChip(label: request.status.label, tone: request.status.tone),
            ],
          ),
          const SizedBox(height: AppSpace.s2),
          Text(request.title, style: AppText.h3),
          const SizedBox(height: AppSpace.s1),
          Row(
            children: [
              Text(request.category.label, style: AppText.bodySecondary),
              if (request.imagePaths.isNotEmpty) ...[
                const SizedBox(width: AppSpace.s3),
                const Icon(AppIcons.images, size: 15, color: AppColors.textSecondary),
                const SizedBox(width: 4),
                Text('${request.imagePaths.length}', style: AppText.bodySecondary),
              ],
              const Spacer(),
              const Icon(AppIcons.chevronRight, size: 18, color: AppColors.textSecondary),
            ],
          ),
        ],
      ),
    );
  }
}
