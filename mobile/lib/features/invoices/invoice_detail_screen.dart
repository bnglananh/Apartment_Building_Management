import 'package:flutter/material.dart';

import '../../core/app_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import '../../widgets/page_title.dart';
import '../../widgets/section_card.dart';
import '../../widgets/status_chip.dart';

class InvoiceDetailScreen extends StatelessWidget {
  const InvoiceDetailScreen({super.key, required this.invoice});

  final Invoice invoice;

  bool get _payable => invoice.status == InvoiceStatus.unpaid || invoice.status == InvoiceStatus.overdue;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Chi tiết hóa đơn', style: AppText.h2)),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s6),
        children: [
          SectionCard(
            padding: const EdgeInsets.all(AppSpace.s4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Overline(Fmt.period(invoice.period))),
                    StatusChip(label: invoice.status.label, tone: invoice.status.tone),
                  ],
                ),
                const SizedBox(height: AppSpace.s3),
                Text(Fmt.vnd(invoice.total), style: AppText.figure(30)),
                const SizedBox(height: AppSpace.s4),
                _Meta(label: 'Mã hóa đơn', value: invoice.code),
                _Meta(label: 'Căn hộ', value: '${AppStore.profile.apartmentCode} · Khuông Việt'),
                _Meta(label: 'Hạn thanh toán', value: Fmt.date(invoice.dueDate)),
                if (invoice.paidAt != null)
                  _Meta(
                    label: 'Thanh toán lúc',
                    value: '${Fmt.time(invoice.paidAt!)} · ${Fmt.date(invoice.paidAt!)}',
                  ),
              ],
            ),
          ),
          const SizedBox(height: AppSpace.s6),
          const Overline('Khoản thu'),
          const SizedBox(height: AppSpace.s3),
          SectionCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                for (var i = 0; i < invoice.items.length; i++) ...[
                  if (i > 0) const Divider(indent: AppSpace.s4, endIndent: AppSpace.s4),
                  _ItemRow(item: invoice.items[i]),
                ],
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: AppSpace.s4, vertical: AppSpace.s4),
                  decoration: const BoxDecoration(
                    color: AppColors.linen,
                    borderRadius: BorderRadius.vertical(bottom: Radius.circular(AppRadius.card)),
                  ),
                  child: Row(
                    children: [
                      Expanded(child: Text('Tổng cộng', style: AppText.h3)),
                      Text(Fmt.vnd(invoice.total), style: AppText.numeric(17)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: _payable
          ? SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s2, AppSpace.s4, AppSpace.s3),
                child: FilledButton(
                  onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Thanh toán VNPay sẽ hoạt động khi nối backend.')),
                  ),
                  child: Text('Thanh toán ${Fmt.vnd(invoice.total)}'),
                ),
              ),
            )
          : null,
    );
  }
}

class _Meta extends StatelessWidget {
  const _Meta({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: AppSpace.s2),
      child: Row(
        children: [
          Expanded(child: Text(label, style: AppText.bodySecondary)),
          Text(value, style: AppText.numeric(14, weight: FontWeight.w500)),
        ],
      ),
    );
  }
}

class _ItemRow extends StatelessWidget {
  const _ItemRow({required this.item});

  final InvoiceItem item;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppSpace.s4, vertical: AppSpace.s3),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item.name, style: AppText.body.copyWith(fontWeight: FontWeight.w500)),
                const SizedBox(height: 2),
                Text(item.detail, style: AppText.caption),
              ],
            ),
          ),
          Text(Fmt.vnd(item.amount), style: AppText.numeric(15, weight: FontWeight.w500)),
        ],
      ),
    );
  }
}
