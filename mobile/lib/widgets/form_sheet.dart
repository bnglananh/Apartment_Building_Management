import 'package:flutter/material.dart';

import '../core/theme/app_theme.dart';
import '../core/theme/tokens.dart';
import 'page_title.dart';

/// Mở form trong bottom sheet: cuộn được, đẩy lên khi bàn phím hiện, nút chính cố định ở đáy.
Future<T?> showFormSheet<T>(BuildContext context, {required WidgetBuilder builder}) =>
    showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      useSafeArea: true,
      builder: builder,
    );

class FormSheet extends StatelessWidget {
  const FormSheet({
    super.key,
    required this.title,
    required this.children,
    required this.submitLabel,
    required this.onSubmit,
    this.formKey,
    this.subtitle,
  });

  final String title;
  final String? subtitle;
  final List<Widget> children;
  final String submitLabel;
  final VoidCallback onSubmit;
  final GlobalKey<FormState>? formKey;

  @override
  Widget build(BuildContext context) {
    final keyboard = MediaQuery.viewInsetsOf(context).bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: keyboard),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Flexible(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(AppSpace.s4, 0, AppSpace.s4, AppSpace.s4),
              child: Form(
                key: formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(title, style: AppText.h1),
                    const SizedBox(height: AppSpace.s2),
                    const Align(alignment: Alignment.centerLeft, child: GoldRule()),
                    if (subtitle != null) ...[
                      const SizedBox(height: AppSpace.s3),
                      Text(subtitle!, style: AppText.bodySecondary),
                    ],
                    const SizedBox(height: AppSpace.s6),
                    ...children,
                  ],
                ),
              ),
            ),
          ),
          DecoratedBox(
            decoration: const BoxDecoration(
              border: Border(top: BorderSide(color: AppColors.sand)),
            ),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s3, AppSpace.s4, AppSpace.s3),
                child: FilledButton(onPressed: onSubmit, child: Text(submitLabel)),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Khoảng cách chuẩn giữa các trường trong form.
const formGap = SizedBox(height: AppSpace.s4);
