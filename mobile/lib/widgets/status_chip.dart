import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';
import '../core/theme/tokens.dart';

/// Tag trạng thái: nền nhạt, chữ đậm, chấm tròn 6px phía trước, bo 6.
class StatusChip extends StatelessWidget {
  const StatusChip({super.key, required this.label, required this.tone});

  final String label;
  final StatusTone tone;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpace.s2, vertical: 3),
      decoration: BoxDecoration(color: tone.bg, borderRadius: AppRadius.controlAll),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: tone.fg, shape: BoxShape.circle),
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: AppText.caption.copyWith(color: tone.fg, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}
