import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';
import '../core/theme/tokens.dart';

/// Tiêu đề trang serif kèm vạch gold 24×2px bên dưới.
class PageTitle extends StatelessWidget {
  const PageTitle(this.title, {super.key, this.subtitle});

  final String title;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: AppText.h1),
        const SizedBox(height: AppSpace.s2),
        const GoldRule(),
        if (subtitle != null) ...[
          const SizedBox(height: AppSpace.s3),
          Text(subtitle!, style: AppText.bodySecondary),
        ],
      ],
    );
  }
}

class GoldRule extends StatelessWidget {
  const GoldRule({super.key, this.width = 24, this.height = 2});

  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: width,
    height: height,
    child: const ColoredBox(color: AppColors.gold),
  );
}

/// Nhãn nhóm nhỏ: chữ hoa, giãn chữ, màu walnut.
class Overline extends StatelessWidget {
  const Overline(this.text, {super.key, this.color});

  final String text;
  final Color? color;

  @override
  Widget build(BuildContext context) =>
      Text(text.toUpperCase(), style: AppText.overline.copyWith(color: color));
}
