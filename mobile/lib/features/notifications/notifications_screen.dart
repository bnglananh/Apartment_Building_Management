import 'package:flutter/material.dart';

import '../../core/demo_data.dart';
import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/empty_view.dart';
import '../../widgets/icon_box.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';
import '../announcements/announcement_detail_screen.dart';
import '../bookings/amenities_screen.dart';
import '../declaration/declaration_screen.dart';
import '../elections/election_screen.dart';
import '../guests/guests_screen.dart';
import '../invoices/invoice_detail_screen.dart';
import '../requests/request_detail_screen.dart';
import '../surveys/surveys_screen.dart';
import '../vehicles/vehicles_screen.dart';

/// Hai tab: thông báo cá nhân (gắn với căn hộ) và bảng tin chung của tòa nhà.
class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key, this.initialTab = 0});

  final int initialTab;

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      initialIndex: initialTab,
      child: Scaffold(
        appBar: AppBar(
          title: Text('Thông báo', style: AppText.h2),
          actions: [
            ValueListenableBuilder(
              valueListenable: DemoStore.notifications,
              builder: (context, list, _) {
                final unread = list.any((n) => !n.read);
                return IconButton(
                  tooltip: 'Đánh dấu tất cả đã đọc',
                  onPressed: unread ? DemoStore.markAllRead : null,
                  icon: Icon(AppIcons.readAll, color: unread ? AppColors.walnut : AppColors.sand),
                );
              },
            ),
            const SizedBox(width: AppSpace.s1),
          ],
          bottom: TabBar(
            tabs: [
              Tab(
                child: ValueListenableBuilder(
                  valueListenable: DemoStore.notifications,
                  builder: (context, list, _) {
                    final unread = list.where((n) => !n.read).length;
                    return Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Text('Cá nhân'),
                        if (unread > 0) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                            decoration: BoxDecoration(
                              color: AppColors.goldSurface,
                              border: Border.all(color: AppColors.goldBorder),
                              borderRadius: const BorderRadius.all(Radius.circular(10)),
                            ),
                            child: Text(
                              '$unread',
                              style: AppText.numeric(11, color: AppColors.onGold, weight: FontWeight.w700),
                            ),
                          ),
                        ],
                      ],
                    );
                  },
                ),
              ),
              const Tab(text: 'Bảng tin'),
            ],
          ),
        ),
        body: const TabBarView(children: [_PersonalTab(), _BoardTab()]),
      ),
    );
  }
}

IconData _kindIcon(NotificationKind k) => switch (k) {
  NotificationKind.invoice => AppIcons.invoices,
  NotificationKind.request => AppIcons.request,
  NotificationKind.guest => AppIcons.guest,
  NotificationKind.vehicle => AppIcons.vehicle,
  NotificationKind.booking => AppIcons.booking,
  NotificationKind.survey => AppIcons.survey,
  NotificationKind.election => AppIcons.election,
  NotificationKind.declaration => AppIcons.declaration,
};

Widget _target(UserNotification n) => switch (n.kind) {
  NotificationKind.invoice => InvoiceDetailScreen(invoice: DemoData.invoices.first),
  NotificationKind.request => RequestDetailScreen(code: n.ref ?? 'PA-0142'),
  NotificationKind.guest => const GuestsScreen(),
  NotificationKind.vehicle => const VehiclesScreen(),
  NotificationKind.booking => const AmenitiesScreen(),
  NotificationKind.survey => const SurveysScreen(),
  NotificationKind.election => const ElectionScreen(),
  NotificationKind.declaration => const DeclarationScreen(),
};

class _PersonalTab extends StatelessWidget {
  const _PersonalTab();

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.notifications,
      builder: (context, list, _) {
        if (list.isEmpty) {
          return const EmptyView(icon: AppIcons.bell, message: 'Chưa có thông báo nào cho căn hộ.');
        }
        final sorted = [...list]..sort((a, b) => b.at.compareTo(a.at));
        final now = DateTime.now();
        final today = sorted.where((n) => Fmt.sameDay(n.at, now)).toList();
        final earlier = sorted.where((n) => !Fmt.sameDay(n.at, now)).toList();

        var i = 0;
        Widget tile(UserNotification n) => StaggerIn(
          index: i++,
          child: _NotificationTile(
            item: n,
            onTap: () {
              DemoStore.markRead(n.id); // TODO: PATCH /api/notifications/{id}/read
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => _target(n)));
            },
          ),
        );

        return ListView(
          padding: const EdgeInsets.only(top: AppSpace.s4, bottom: AppSpace.s6),
          children: [
            if (today.isNotEmpty) ...[const _GroupLabel('Hôm nay'), for (final n in today) tile(n)],
            if (earlier.isNotEmpty) ...[const _GroupLabel('Trước đó'), for (final n in earlier) tile(n)],
          ],
        );
      },
    );
  }
}

class _GroupLabel extends StatelessWidget {
  const _GroupLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s2),
    child: Overline(text),
  );
}

class _NotificationTile extends StatelessWidget {
  const _NotificationTile({required this.item, required this.onTap});

  final UserNotification item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final unread = !item.read;
    return AnimatedContainer(
      duration: AppMotion.base,
      color: unread ? AppColors.white : Colors.transparent,
      child: InkWell(
        onTap: onTap,
        child: Container(
          decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: AppColors.sandSoft)),
          ),
          padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s3, AppSpace.s4, AppSpace.s3),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              IconBox(
                _kindIcon(item.kind),
                size: 40,
                color: unread ? AppColors.goldDeep : AppColors.textSecondary,
                background: unread ? const Color(0xFFF6EFE2) : AppColors.linen,
              ),
              const SizedBox(width: AppSpace.s3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            item.title,
                            style: AppText.h3.copyWith(
                              fontWeight: unread ? FontWeight.w600 : FontWeight.w500,
                              color: unread ? AppColors.espresso : AppColors.walnut,
                            ),
                          ),
                        ),
                        const SizedBox(width: AppSpace.s2),
                        Text(Fmt.relative(item.at), style: AppText.caption),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      item.body,
                      style: AppText.bodySecondary,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              SizedBox(
                width: AppSpace.s4,
                child: AnimatedOpacity(
                  duration: AppMotion.base,
                  opacity: unread ? 1 : 0,
                  child: Padding(
                    padding: const EdgeInsets.only(top: 6, left: 8),
                    child: Container(
                      width: 8,
                      height: 8,
                      decoration: const BoxDecoration(color: AppColors.gold, shape: BoxShape.circle),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BoardTab extends StatelessWidget {
  const _BoardTab();

  @override
  Widget build(BuildContext context) {
    final list = DemoData.announcements;
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s4, AppSpace.s4, AppSpace.s6),
      itemCount: list.length,
      separatorBuilder: (_, _) => const SizedBox(height: AppSpace.s3),
      itemBuilder: (context, i) => StaggerIn(
        index: i,
        child: AnnouncementTile(item: list[i]),
      ),
    );
  }
}

/// Thẻ bảng tin, dùng ở Trang chủ và tab Bảng tin.
class AnnouncementTile extends StatelessWidget {
  const AnnouncementTile({super.key, required this.item});

  final Announcement item;

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      onTap: () => Navigator.of(
        context,
      ).push(MaterialPageRoute(builder: (_) => AnnouncementDetailScreen(announcement: item))),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                '${Fmt.time(item.publishedAt)} · ${Fmt.date(item.publishedAt)}',
                style: AppText.caption.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
              ),
              const Spacer(),
              if (item.important) const StatusChip(label: 'Quan trọng', tone: StatusTone.warning),
            ],
          ),
          const SizedBox(height: AppSpace.s2),
          Text(item.title, style: AppText.h3),
          const SizedBox(height: AppSpace.s1),
          Text(item.summary, style: AppText.bodySecondary, maxLines: 2, overflow: TextOverflow.ellipsis),
        ],
      ),
    );
  }
}
