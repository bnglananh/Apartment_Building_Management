import 'package:flutter/material.dart';

import '../../core/app_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/stagger_in.dart';
import '../../widgets/status_chip.dart';
import 'invoice_detail_screen.dart';

class InvoicesScreen extends StatelessWidget {
  const InvoicesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final invoices = AppStore.invoices;
    final outstanding = invoices
        .where((i) => i.status == InvoiceStatus.unpaid || i.status == InvoiceStatus.overdue)
        .fold<int>(0, (s, i) => s + i.total);

    return SafeArea(
      bottom: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s6, AppSpace.s4, AppSpace.s6),
        children: [
          PageTitle('Hóa đơn', subtitle: 'Căn hộ ${AppStore.profile.apartmentCode} · Chung cư Khuông Việt'),
          const SizedBox(height: AppSpace.s6),
          Container(
            padding: const EdgeInsets.all(AppSpace.s4),
            decoration: const BoxDecoration(color: AppColors.linen, borderRadius: AppRadius.cardAll),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Overline('Cần thanh toán'),
                      const SizedBox(height: AppSpace.s1),
                      Text(Fmt.vnd(outstanding), style: AppText.figure(24)),
                    ],
                  ),
                ),
                const Icon(AppIcons.card, size: 28, color: AppColors.walnut),
              ],
            ),
          ),
          const SizedBox(height: AppSpace.s6),
          const Overline('Lịch sử'),
          const SizedBox(height: AppSpace.s3),
          for (var i = 0; i < invoices.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpace.s3),
              child: StaggerIn(
                index: i,
                child: _InvoiceTile(invoice: invoices[i]),
              ),
            ),
        ],
      ),
    );
  }
}

class _InvoiceTile extends StatelessWidget {
  const _InvoiceTile({required this.invoice});

  final Invoice invoice;

  @override
  Widget build(BuildContext context) {
    final sub = invoice.status == InvoiceStatus.paid && invoice.paidAt != null
        ? 'Đã trả ${Fmt.date(invoice.paidAt!)}'
        : 'Hạn ${Fmt.date(invoice.dueDate)}';

    return SectionCard(
      onTap: () => Navigator.of(
        context,
      ).push(MaterialPageRoute(builder: (_) => InvoiceDetailScreen(invoice: invoice))),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(Fmt.period(invoice.period), style: AppText.h3),
                const SizedBox(height: AppSpace.s1),
                Text('${invoice.code} · $sub', style: AppText.caption),
                const SizedBox(height: AppSpace.s2),
                StatusChip(label: invoice.status.label, tone: invoice.status.tone),
              ],
            ),
          ),
          Text(Fmt.vnd(invoice.total), style: AppText.numeric(15)),
          const SizedBox(width: AppSpace.s1),
          const Icon(AppIcons.chevronRight, size: 18, color: AppColors.textSecondary),
        ],
      ),
    );
  }
}
