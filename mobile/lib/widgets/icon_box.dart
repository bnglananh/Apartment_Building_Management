import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';

/// Ô vuông nền linen chứa icon walnut — đầu dòng cho thẻ xe, thông báo, thành viên.
class IconBox extends StatelessWidget {
  const IconBox(this.icon, {super.key, this.size = 44, this.color = AppColors.walnut, this.background});

  final IconData icon;
  final double size;
  final Color color;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: background ?? AppColors.linen, borderRadius: AppRadius.controlAll),
      alignment: Alignment.center,
      child: Icon(icon, size: size * 0.5, color: color),
    );
  }
}
