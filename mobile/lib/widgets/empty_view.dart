import 'package:flutter/material.dart';

import '../core/theme/app_icons.dart';
import '../core/theme/app_theme.dart';
import '../core/theme/tokens.dart';

/// Trạng thái rỗng: icon nét mảnh màu sand 48px, một câu mô tả, một nút hành động.
class EmptyView extends StatelessWidget {
  const EmptyView({
    super.key,
    required this.message,
    this.icon = AppIcons.empty,
    this.actionLabel,
    this.onAction,
  });

  final String message;
  final IconData icon;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpace.s8),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 48, color: AppColors.placeholder),
            const SizedBox(height: AppSpace.s4),
            Text(message, style: AppText.bodySecondary, textAlign: TextAlign.center),
            if (actionLabel != null) ...[
              const SizedBox(height: AppSpace.s6),
              OutlinedButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}
