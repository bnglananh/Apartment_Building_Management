import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';
import '../core/theme/tokens.dart';

/// Ô nhập có nhãn đặt phía trên. Trường bắt buộc đánh dấu bằng chấm gold (không dùng * đỏ).
class LabeledField extends StatelessWidget {
  const LabeledField({super.key, required this.label, required this.child, this.required = false});

  final String label;
  final Widget child;
  final bool required;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(label, style: AppText.caption.copyWith(color: AppColors.walnut)),
            if (required) ...[
              const SizedBox(width: 6),
              Container(
                width: 5,
                height: 5,
                decoration: const BoxDecoration(color: AppColors.gold, shape: BoxShape.circle),
              ),
            ],
          ],
        ),
        const SizedBox(height: AppSpace.s2),
        child,
      ],
    );
  }
}
