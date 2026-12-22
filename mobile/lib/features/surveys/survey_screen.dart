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

/// Trả lời một khảo sát. Đã trả lời hoặc đã đóng → hiện trạng thái thay cho form.
class SurveyScreen extends StatefulWidget {
  const SurveyScreen({super.key, required this.survey});

  final Survey survey;

  @override
  State<SurveyScreen> createState() => _SurveyScreenState();
}

class _SurveyScreenState extends State<SurveyScreen> {
  final _single = <String, String>{};
  final _multiple = <String, Set<String>>{};
  final _text = <String, TextEditingController>{};
  final _keys = <String, GlobalKey>{};
  final _missing = <String>{};

  Survey get s => widget.survey;

  @override
  void initState() {
    super.initState();
    for (final q in s.questions) {
      _keys[q.id] = GlobalKey();
      if (q.type == QuestionType.text) _text[q.id] = TextEditingController();
    }
  }

  @override
  void dispose() {
    for (final c in _text.values) {
      c.dispose();
    }
    super.dispose();
  }

  bool _answered(SurveyQuestion q) => switch (q.type) {
    QuestionType.single => _single.containsKey(q.id),
    QuestionType.multiple => (_multiple[q.id] ?? const {}).isNotEmpty,
    QuestionType.text => _text[q.id]!.text.trim().isNotEmpty,
  };

  int get _answeredCount => s.questions.where(_answered).length;

  void _touch(String id, VoidCallback change) => setState(() {
    change();
    _missing.remove(id);
  });

  Future<void> _submit() async {
    final missing = [
      for (final q in s.questions)
        if (q.required && !_answered(q)) q.id,
    ];
    if (missing.isNotEmpty) {
      setState(() => _missing.addAll(missing));
      final ctx = _keys[missing.first]!.currentContext;
      if (ctx != null) {
        await Scrollable.ensureVisible(
          ctx,
          duration: AppMotion.slow,
          curve: AppMotion.standard,
          alignment: 0.1,
        );
      }
      return;
    }
    DemoStore.submitSurvey(s.id, {
      ..._single,
      for (final e in _multiple.entries) e.key: e.value.toList(),
      for (final e in _text.entries)
        if (e.value.text.trim().isNotEmpty) e.key: e.value.text.trim(),
    });
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.surveyResponses,
      builder: (context, responses, _) {
        final answeredAt = responses[s.id];
        final open = s.isOpenAt(DateTime.now());
        final showForm = answeredAt == null && open;

        return Scaffold(
          appBar: AppBar(title: Text('Khảo sát', style: AppText.h2)),
          body: AnimatedSwitcher(
            duration: AppMotion.slow,
            switchInCurve: AppMotion.standard,
            child: showForm
                ? _buildForm()
                : _Done(key: const ValueKey('done'), survey: s, answeredAt: answeredAt),
          ),
          bottomNavigationBar: showForm
              ? BottomActionBar(
                  child: Row(
                    children: [
                      Text(
                        '$_answeredCount/${s.questions.length}',
                        style: AppText.numeric(15, color: AppColors.textSecondary),
                      ),
                      const SizedBox(width: AppSpace.s4),
                      Expanded(
                        child: FilledButton(onPressed: _submit, child: const Text('Gửi ý kiến')),
                      ),
                    ],
                  ),
                )
              : null,
        );
      },
    );
  }

  Widget _buildForm() {
    return ListView(
      key: const ValueKey('form'),
      padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s8),
      children: [
        PageTitle(s.title, subtitle: s.description),
        const SizedBox(height: AppSpace.s4),
        Wrap(
          spacing: AppSpace.s2,
          runSpacing: AppSpace.s2,
          children: [
            StatusChip(label: 'Đến ${Fmt.date(s.deadline)}', tone: StatusTone.warning),
            if (s.anonymous) const StatusChip(label: 'Ẩn danh', tone: StatusTone.info),
          ],
        ),
        if (s.anonymous) ...[
          const SizedBox(height: AppSpace.s3),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(AppIcons.shield, size: 18, color: AppColors.sage),
              const SizedBox(width: AppSpace.s2),
              Expanded(
                child: Text(
                  'Ban quản lý chỉ thấy kết quả tổng hợp, không biết căn hộ nào trả lời gì.',
                  style: AppText.caption,
                ),
              ),
            ],
          ),
        ],
        const SizedBox(height: AppSpace.s6),
        for (var i = 0; i < s.questions.length; i++)
          Padding(
            key: _keys[s.questions[i].id],
            padding: const EdgeInsets.only(bottom: AppSpace.s3),
            child: StaggerIn(index: i, child: _question(i, s.questions[i])),
          ),
      ],
    );
  }

  Widget _question(int index, SurveyQuestion q) {
    final error = _missing.contains(q.id);
    final hint = switch (q.type) {
      QuestionType.single => 'Chọn một',
      QuestionType.multiple => 'Chọn một hoặc nhiều',
      QuestionType.text => q.required ? 'Tự luận' : 'Không bắt buộc',
    };

    return AnimatedContainer(
      duration: AppMotion.base,
      decoration: BoxDecoration(
        borderRadius: AppRadius.cardAll,
        border: Border.all(color: error ? AppColors.error : Colors.transparent),
      ),
      child: SectionCard(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s4, AppSpace.s4, AppSpace.s2),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Overline('Câu ${index + 1}/${s.questions.length}'),
                if (q.required) ...[
                  const SizedBox(width: 6),
                  Container(
                    width: 5,
                    height: 5,
                    decoration: const BoxDecoration(color: AppColors.gold, shape: BoxShape.circle),
                  ),
                ],
                const Spacer(),
                Text(hint, style: AppText.caption),
              ],
            ),
            const SizedBox(height: AppSpace.s2),
            Text(q.text, style: AppText.h3),
            const SizedBox(height: AppSpace.s2),
            switch (q.type) {
              QuestionType.single => RadioGroup<String>(
                groupValue: _single[q.id],
                onChanged: (v) => _touch(q.id, () => _single[q.id] = v!),
                child: Column(
                  children: [
                    for (final o in q.options)
                      RadioListTile<String>(
                        value: o,
                        title: Text(o, style: AppText.body),
                        contentPadding: EdgeInsets.zero,
                        visualDensity: VisualDensity.compact,
                      ),
                  ],
                ),
              ),
              QuestionType.multiple => Column(
                children: [
                  for (final o in q.options)
                    CheckboxListTile(
                      value: _multiple[q.id]?.contains(o) ?? false,
                      onChanged: (v) => _touch(q.id, () {
                        final set = _multiple.putIfAbsent(q.id, () => <String>{});
                        v! ? set.add(o) : set.remove(o);
                      }),
                      title: Text(o, style: AppText.body),
                      controlAffinity: ListTileControlAffinity.leading,
                      contentPadding: EdgeInsets.zero,
                      visualDensity: VisualDensity.compact,
                    ),
                ],
              ),
              QuestionType.text => Padding(
                padding: const EdgeInsets.only(top: AppSpace.s1, bottom: AppSpace.s3),
                child: TextField(
                  controller: _text[q.id],
                  maxLines: 4,
                  minLines: 3,
                  maxLength: 500,
                  textCapitalization: TextCapitalization.sentences,
                  onChanged: (_) => setState(() => _missing.remove(q.id)),
                  decoration: const InputDecoration(hintText: 'Ý kiến của bạn…'),
                ),
              ),
            },
            AnimatedSize(
              duration: AppMotion.base,
              alignment: Alignment.topLeft,
              child: error
                  ? Padding(
                      padding: const EdgeInsets.only(bottom: AppSpace.s2),
                      child: Text(
                        'Vui lòng trả lời câu này',
                        style: AppText.caption.copyWith(color: AppColors.error),
                      ),
                    )
                  : const SizedBox(width: double.infinity),
            ),
          ],
        ),
      ),
    );
  }
}

class _Done extends StatelessWidget {
  const _Done({super.key, required this.survey, required this.answeredAt});

  final Survey survey;
  final DateTime? answeredAt;

  @override
  Widget build(BuildContext context) {
    final thanked = answeredAt != null;
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpace.s8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              thanked ? AppIcons.checkCircle : AppIcons.clock,
              size: 56,
              color: thanked ? AppColors.sage : AppColors.sand,
            ),
            const SizedBox(height: AppSpace.s4),
            Text(
              thanked ? 'Cảm ơn ý kiến của bạn' : 'Khảo sát đã đóng',
              style: AppText.h1,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpace.s3),
            const GoldRule(),
            const SizedBox(height: AppSpace.s4),
            Text(survey.title, style: AppText.h3, textAlign: TextAlign.center),
            const SizedBox(height: AppSpace.s2),
            Text(
              thanked
                  ? 'Đã gửi lúc ${Fmt.time(answeredAt!)} · ${Fmt.date(answeredAt!)}.\n'
                        'Kết quả tổng hợp sẽ được công bố sau ngày ${Fmt.date(survey.deadline)}.'
                  : 'Khảo sát đóng ngày ${Fmt.date(survey.deadline)} với '
                        '${survey.responses} căn hộ tham gia.',
              style: AppText.bodySecondary,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpace.s8),
            OutlinedButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Quay lại')),
          ],
        ),
      ),
    );
  }
}
