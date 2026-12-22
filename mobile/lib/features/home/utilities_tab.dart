import 'package:flutter/material.dart';

import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../feature_links.dart';

/// Tab Tiện ích: toàn bộ dịch vụ cư dân, chia nhóm.
class UtilitiesTab extends StatelessWidget {
  const UtilitiesTab({super.key});

  static const _groups = [
    ('Dịch vụ', [Feature.requests, Feature.bookings, Feature.vehicles, Feature.guests]),
    ('Cộng đồng', [Feature.elections, Feature.surveys, Feature.declaration, Feature.messageBoard]),
  ];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s6, AppSpace.s4, AppSpace.s6),
        children: [
          const PageTitle('Tiện ích'),
          for (final (title, features) in _groups) ...[
            const SizedBox(height: AppSpace.s6),
            Overline(title),
            const SizedBox(height: AppSpace.s3),
            SectionCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (var i = 0; i < features.length; i++) ...[
                    if (i > 0) const Divider(indent: 56),
                    _FeatureRow(feature: features[i]),
                  ],
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _FeatureRow extends StatelessWidget {
  const _FeatureRow({required this.feature});

  final Feature feature;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () => openFeature(context, feature),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: AppSpace.s4, vertical: 14),
        child: Row(
          children: [
            Icon(feature.icon, size: 22, color: AppColors.walnut),
            const SizedBox(width: AppSpace.s4),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(feature.label, style: AppText.body.copyWith(fontWeight: FontWeight.w500)),
                  Text(feature.description, style: AppText.caption),
                ],
              ),
            ),
            if (!feature.ready)
              Padding(
                padding: const EdgeInsets.only(right: AppSpace.s2),
                child: Text('Sắp có', style: AppText.caption),
              ),
            const Icon(AppIcons.chevronRight, size: 18, color: AppColors.textSecondary),
          ],
        ),
      ),
    );
  }
}
