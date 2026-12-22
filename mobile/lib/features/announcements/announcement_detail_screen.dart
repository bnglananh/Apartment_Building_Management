import 'package:flutter/material.dart';

import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/page_title.dart';
import '../../widgets/status_chip.dart';

class AnnouncementDetailScreen extends StatelessWidget {
  const AnnouncementDetailScreen({super.key, required this.announcement});

  final Announcement announcement;

  @override
  Widget build(BuildContext context) {
    final a = announcement;
    return Scaffold(
      appBar: AppBar(title: Text('Bảng tin', style: AppText.h2)),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s12),
        children: [
          if (a.important) ...[
            const Align(
              alignment: Alignment.centerLeft,
              child: StatusChip(label: 'Quan trọng', tone: StatusTone.warning),
            ),
            const SizedBox(height: AppSpace.s3),
          ],
          Text(a.title, style: AppText.h1),
          const SizedBox(height: AppSpace.s3),
          const Align(alignment: Alignment.centerLeft, child: GoldRule()),
          const SizedBox(height: AppSpace.s3),
          Row(
            children: [
              const Icon(AppIcons.channel, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 6),
              Text(a.author, style: AppText.caption),
              const SizedBox(width: AppSpace.s3),
              const Icon(AppIcons.clock, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 6),
              Text(
                '${Fmt.time(a.publishedAt)} · ${Fmt.date(a.publishedAt)}',
                style: AppText.caption.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
              ),
            ],
          ),
          const SizedBox(height: AppSpace.s6),
          Text(a.body ?? a.summary, style: AppText.body.copyWith(height: 1.65)),
        ],
      ),
    );
  }
}
