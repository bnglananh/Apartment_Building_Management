import 'package:flutter/material.dart';

import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';
import 'survey_screen.dart';

class SurveysScreen extends StatelessWidget {
  const SurveysScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Khảo sát', style: AppText.h2)),
      body: ValueListenableBuilder(
        valueListenable: DemoStore.surveyResponses,
        builder: (context, answered, _) {
          final now = DateTime.now();
          final open = DemoStore.surveys.where((s) => s.isOpenAt(now)).toList()
            ..sort((a, b) => a.deadline.compareTo(b.deadline));
          final closed = DemoStore.surveys.where((s) => !s.isOpenAt(now)).toList();
          final pending = open.where((s) => !answered.containsKey(s.id)).length;

          var i = 0;
          Widget tile(Survey s) => Padding(
            padding: const EdgeInsets.only(bottom: AppSpace.s3),
            child: StaggerIn(
              index: i++,
              child: _SurveyCard(survey: s, answeredAt: answered[s.id]),
            ),
          );

          return ListView(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
            children: [
              Text(
                pending == 0
                    ? 'Bạn đã trả lời hết các khảo sát đang mở. Cảm ơn bạn!'
                    : 'Có $pending khảo sát đang chờ ý kiến của bạn.',
                style: AppText.bodySecondary,
              ),
              const SizedBox(height: AppSpace.s6),
              const Overline('Đang mở'),
              const SizedBox(height: AppSpace.s3),
              for (final s in open) tile(s),
              if (closed.isNotEmpty) ...[
                const SizedBox(height: AppSpace.s4),
                const Overline('Đã đóng'),
                const SizedBox(height: AppSpace.s3),
                for (final s in closed) tile(s),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _SurveyCard extends StatelessWidget {
  const _SurveyCard({required this.survey, required this.answeredAt});

  final Survey survey;
  final DateTime? answeredAt;

  @override
  Widget build(BuildContext context) {
    final s = survey;
    final open = s.isOpenAt(DateTime.now());
    final daysLeft = s.deadline.difference(DateTime.now()).inDays;
    final (label, tone) = answeredAt != null
        ? ('Đã trả lời', StatusTone.success)
        : open
        ? ('Chưa trả lời', StatusTone.warning)
        : ('Đã đóng', StatusTone.neutral);

    return SectionCard(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => SurveyScreen(survey: s))),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              StatusChip(label: label, tone: tone),
              if (s.anonymous) ...[
                const SizedBox(width: AppSpace.s2),
                const StatusChip(label: 'Ẩn danh', tone: StatusTone.info),
              ],
              const Spacer(),
              const Icon(AppIcons.chevronRight, size: 18, color: AppColors.textSecondary),
            ],
          ),
          const SizedBox(height: AppSpace.s3),
          Text(s.title, style: AppText.h3),
          const SizedBox(height: AppSpace.s1),
          Text(s.description, style: AppText.bodySecondary, maxLines: 2, overflow: TextOverflow.ellipsis),
          const SizedBox(height: AppSpace.s3),
          Row(
            children: [
              const Icon(AppIcons.question, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 6),
              Text('${s.questions.length} câu', style: AppText.caption),
              const SizedBox(width: AppSpace.s4),
              const Icon(AppIcons.clock, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  open
                      ? (daysLeft < 1 ? 'Đóng hôm nay' : 'Còn $daysLeft ngày · đến ${Fmt.date(s.deadline)}')
                      : 'Đóng ngày ${Fmt.date(s.deadline)}',
                  style: AppText.caption.copyWith(
                    color: open && daysLeft < 3 ? StatusTone.warning.fg : null,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
