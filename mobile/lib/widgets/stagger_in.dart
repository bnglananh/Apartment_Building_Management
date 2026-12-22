import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';

/// Phần tử danh sách xuất hiện lần lượt: mờ dần + trượt lên 8px.
/// Cách nhau 40ms, tối đa 8 phần tử đầu; phần tử sau hiện cùng lúc với phần tử thứ 8.
class StaggerIn extends StatefulWidget {
  const StaggerIn({super.key, required this.index, required this.child});

  final int index;
  final Widget child;

  @override
  State<StaggerIn> createState() => _StaggerInState();
}

class _StaggerInState extends State<StaggerIn> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: AppMotion.slow);
  late final Animation<double> _t = CurvedAnimation(parent: _c, curve: AppMotion.standard);

  @override
  void initState() {
    super.initState();
    final slot = widget.index.clamp(0, AppMotion.staggerMax - 1);
    Future.delayed(AppMotion.stagger * slot, () {
      if (mounted) _c.forward();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduced = AppMotion.reduced(context);
    return AnimatedBuilder(
      animation: _t,
      builder: (context, child) => Opacity(
        opacity: _t.value,
        child: reduced ? child : Transform.translate(offset: Offset(0, 8 * (1 - _t.value)), child: child),
      ),
      child: widget.child,
    );
  }
}
