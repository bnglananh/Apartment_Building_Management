import 'package:flutter/material.dart';

import 'dart:math' as math;

import '../../core/demo_data.dart';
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
import '../feature_links.dart';
import '../invoices/invoice_detail_screen.dart';
import '../notifications/notifications_screen.dart';

class HomeTab extends StatelessWidget {
  const HomeTab({super.key, required this.onOpenInvoices});

  final VoidCallback onOpenInvoices;

  static const _headerHeight = 180.0;
  static const _cardOverlap = 64.0;

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    final current = DemoData.invoices.first;

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        Stack(
          children: [
            Container(
              height: topInset + _headerHeight,
              color: AppColors.espresso,
              padding: EdgeInsets.fromLTRB(AppSpace.s4, topInset + AppSpace.s4, AppSpace.s2, 0),
              child: const _Greeting(),
            ),
            Padding(
              padding: EdgeInsets.fromLTRB(
                AppSpace.s4,
                topInset + _headerHeight - _cardOverlap,
                AppSpace.s4,
                0,
              ),
              child: _CurrentInvoiceCard(invoice: current),
            ),
          ],
        ),
        const SizedBox(height: AppSpace.s6),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: AppSpace.s4),
          child: _Shortcuts(),
        ),
        const SizedBox(height: AppSpace.s8),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpace.s4),
          child: Row(
            children: [
              Expanded(child: Text('Thông báo mới', style: AppText.h2)),
              TextButton(
                onPressed: () => Navigator.of(
                  context,
                ).push(MaterialPageRoute(builder: (_) => const NotificationsScreen(initialTab: 1))),
                child: const Text('Xem tất cả'),
              ),
            ],
          ),
        ),
        const SizedBox(height: AppSpace.s2),
        for (var i = 0; i < DemoData.announcements.length; i++)
          Padding(
            padding: const EdgeInsets.fromLTRB(AppSpace.s4, 0, AppSpace.s4, AppSpace.s3),
            child: StaggerIn(
              index: i,
              child: AnnouncementTile(item: DemoData.announcements[i]),
            ),
          ),
        const SizedBox(height: AppSpace.s6),
      ],
    );
  }
}

class _Greeting extends StatelessWidget {
  const _Greeting();

  @override
  Widget build(BuildContext context) {
    const p = DemoData.profile;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: AppSpace.s1),
              Text(
                '${Fmt.greeting(DateTime.now())}, ${p.salutation}',
                style: AppText.body.copyWith(color: AppColors.onDarkMuted),
              ),
              const SizedBox(height: AppSpace.s1),
              Text(
                '${p.apartmentCode} · ${p.building}',
                style: AppText.h1.copyWith(color: AppColors.goldLight, fontSize: 24),
              ),
            ],
          ),
        ),
        const _BellButton(),
      ],
    );
  }
}

class _CurrentInvoiceCard extends StatelessWidget {
  const _CurrentInvoiceCard({required this.invoice});

  final Invoice invoice;

  void _openDetail(BuildContext context) =>
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => InvoiceDetailScreen(invoice: invoice)));

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      elevated: true,
      padding: const EdgeInsets.all(AppSpace.s4),
      onTap: () => _openDetail(context),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Overline('Hóa đơn ${Fmt.period(invoice.period)}')),
              StatusChip(label: invoice.status.label, tone: invoice.status.tone),
            ],
          ),
          const SizedBox(height: AppSpace.s3),
          Text(Fmt.vnd(invoice.total), style: AppText.figure(30)),
          const SizedBox(height: AppSpace.s1),
          Text('Hạn thanh toán ${Fmt.date(invoice.dueDate)}', style: AppText.bodySecondary),
          const SizedBox(height: AppSpace.s4),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(onPressed: () => _openDetail(context), child: const Text('Chi tiết')),
              ),
              const SizedBox(width: AppSpace.s3),
              Expanded(
                child: FilledButton(onPressed: () => _openDetail(context), child: const Text('Thanh toán')),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Shortcuts extends StatelessWidget {
  const _Shortcuts();

  static const _items = Feature.values;

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      padding: const EdgeInsets.symmetric(vertical: AppSpace.s2, horizontal: AppSpace.s1),
      child: GridView.count(
        crossAxisCount: 4,
        padding: EdgeInsets.zero,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        childAspectRatio: 1.3,
        children: [
          for (final f in _items)
            InkWell(
              borderRadius: AppRadius.controlAll,
              onTap: () => openFeature(context, f),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(f.icon, size: 26, color: AppColors.walnut),
                  const SizedBox(height: AppSpace.s2),
                  Text(
                    f.label,
                    style: AppText.caption.copyWith(color: AppColors.espresso),
                    textAlign: TextAlign.center,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

/// Chuông có chấm gold khi còn thông báo chưa đọc; lắc một lần khi vào Trang chủ nếu có tin mới.
class _BellButton extends StatefulWidget {
  const _BellButton();

  @override
  State<_BellButton> createState() => _BellButtonState();
}

class _BellButtonState extends State<_BellButton> with SingleTickerProviderStateMixin {
  late final _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 700));

  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 600), () {
      if (!mounted || DemoStore.unreadCount == 0 || AppMotion.reduced(context)) return;
      _shake.forward(from: 0);
    });
  }

  @override
  void dispose() {
    _shake.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.notifications,
      builder: (context, list, _) {
        final unread = list.where((n) => !n.read).length;
        return IconButton(
          tooltip: unread > 0 ? 'Thông báo, $unread chưa đọc' : 'Thông báo',
          onPressed: () =>
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const NotificationsScreen())),
          icon: AnimatedBuilder(
            animation: _shake,
            builder: (context, child) {
              // Dao động tắt dần quanh móc treo phía trên.
              final t = _shake.value;
              final angle = math.sin(t * math.pi * 6) * (1 - t) * 0.35;
              return Transform.rotate(angle: angle, alignment: Alignment.topCenter, child: child);
            },
            child: Badge(
              isLabelVisible: unread > 0,
              backgroundColor: AppColors.gold,
              smallSize: 8,
              child: const Icon(AppIcons.bell, color: AppColors.ivory),
            ),
          ),
        );
      },
    );
  }
}
