import 'package:flutter/material.dart';

import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import 'booking_screen.dart';

IconData amenityIcon(Amenity a) => switch (a.id) {
  'gym' => AppIcons.gym,
  'pool' => AppIcons.pool,
  'bbq' => AppIcons.bbq,
  'library' => AppIcons.library,
  _ => AppIcons.booking,
};

String hourLabel(int h) => '${h.toString().padLeft(2, '0')}:00';

String priceLabel(int pricePerHour) => pricePerHour == 0 ? 'Miễn phí' : '${Fmt.vnd(pricePerHour)}/giờ';

class AmenitiesScreen extends StatelessWidget {
  const AmenitiesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Đặt tiện ích', style: AppText.h2)),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
        children: [
          ValueListenableBuilder(
            valueListenable: DemoStore.bookings,
            builder: (context, bookings, _) {
              if (bookings.isEmpty) return const SizedBox.shrink();
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Overline('Lịch đã đặt'),
                  const SizedBox(height: AppSpace.s3),
                  for (final b in bookings) ...[
                    _BookingCard(booking: b),
                    const SizedBox(height: AppSpace.s3),
                  ],
                  const SizedBox(height: AppSpace.s3),
                ],
              );
            },
          ),
          const Overline('Tiện ích của tòa nhà'),
          const SizedBox(height: AppSpace.s3),
          for (var i = 0; i < DemoStore.amenities.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpace.s3),
              child: StaggerIn(
                index: i,
                child: _AmenityTile(amenity: DemoStore.amenities[i]),
              ),
            ),
        ],
      ),
    );
  }
}

class _AmenityTile extends StatelessWidget {
  const _AmenityTile({required this.amenity});

  final Amenity amenity;

  @override
  Widget build(BuildContext context) {
    final a = amenity;
    return SectionCard(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => BookingScreen(amenity: a))),
      child: Row(
        children: [
          Icon(amenityIcon(a), size: 28, color: AppColors.walnut),
          const SizedBox(width: AppSpace.s4),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(a.name, style: AppText.h3),
                const SizedBox(height: 2),
                Text(a.location, style: AppText.bodySecondary),
                const SizedBox(height: AppSpace.s1),
                Text(
                  '${hourLabel(a.openHour)}–${hourLabel(a.closeHour)} · ${priceLabel(a.pricePerHour)}',
                  style: AppText.caption.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                ),
              ],
            ),
          ),
          const Icon(AppIcons.chevronRight, size: 18, color: AppColors.textSecondary),
        ],
      ),
    );
  }
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({required this.booking});

  final AmenityBooking booking;

  @override
  Widget build(BuildContext context) {
    final b = booking;
    return SectionCard(
      child: Row(
        children: [
          Container(
            width: 52,
            padding: const EdgeInsets.symmetric(vertical: AppSpace.s2),
            decoration: const BoxDecoration(color: AppColors.linen, borderRadius: AppRadius.controlAll),
            child: Column(
              children: [
                Text('${b.date.day}'.padLeft(2, '0'), style: AppText.figure(20)),
                Text('Th ${b.date.month}', style: AppText.caption.copyWith(fontSize: 11)),
              ],
            ),
          ),
          const SizedBox(width: AppSpace.s4),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(b.amenity.name, style: AppText.h3),
                const SizedBox(height: 2),
                Text(
                  '${hourLabel(b.startHour)}–${hourLabel(b.endHour)} · ${b.hours} giờ',
                  style: AppText.numeric(14, weight: FontWeight.w500, color: AppColors.walnut),
                ),
              ],
            ),
          ),
          TextButton(
            onPressed: () => DemoStore.cancelBooking(b),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            child: const Text('Hủy'),
          ),
        ],
      ),
    );
  }
}
