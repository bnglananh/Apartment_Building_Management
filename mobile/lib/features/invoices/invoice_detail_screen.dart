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
                  onPressed: () => _openPaymentSheet(context),
                  child: Text('Thanh toán ${Fmt.vnd(invoice.total)}'),
                ),
              ),
            )
          : null,
    );
  }

  void _openPaymentSheet(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(AppRadius.sheet)),
      ),
      builder: (_) => _PaymentSheet(invoice: invoice),
    );
  }
}

class _PaymentSheet extends StatefulWidget {
  const _PaymentSheet({required this.invoice});
  final Invoice invoice;

  @override
  State<_PaymentSheet> createState() => _PaymentSheetState();
}

class _PaymentSheetState extends State<_PaymentSheet> {
  String _method = 'VIETQR';
  bool _loadingQr = true;
  bool _confirming = false;
  Map<String, dynamic>? _qr;

  @override
  void initState() {
    super.initState();
    _loadQr();
  }

  Future<void> _loadQr() async {
    setState(() => _loadingQr = true);
    try {
      final data = await AppStore.createVietQr(widget.invoice.code);
      if (mounted) setState(() => _qr = data);
    } catch (_) {
      // ignore
    } finally {
      if (mounted) setState(() => _loadingQr = false);
    }
  }

  Future<void> _confirm() async {
    setState(() => _confirming = true);
    try {
      await AppStore.confirmVietQr(widget.invoice.code);
      if (!mounted) return;
      Navigator.of(context).pop();
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Đã gửi báo chuyển khoản VietQR cho ${widget.invoice.code}. Kế toán sẽ đối soát và xác nhận.')),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Không thể xác nhận thanh toán: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _confirming = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s4, AppSpace.s4, AppSpace.s6),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Thanh toán ${widget.invoice.code}', style: AppText.h2),
            const SizedBox(height: AppSpace.s3),
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'VIETQR', label: Text('VietQR')),
                ButtonSegment(value: 'CASH', label: Text('Tiền mặt')),
              ],
              selected: {_method},
              onSelectionChanged: (s) => setState(() => _method = s.first),
            ),
            const SizedBox(height: AppSpace.s4),
            if (_method == 'VIETQR') ...[
              if (_loadingQr)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: AppSpace.s8),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (_qr != null) ...[
                Center(
                  child: ClipRRect(
                    borderRadius: AppRadius.controlAll,
                    child: Image.network(
                      '${_qr!['qrImageUrl']}',
                      height: 210,
                      fit: BoxFit.contain,
                      errorBuilder: (_, _, _) => const Icon(Icons.qr_code_2, size: 120),
                    ),
                  ),
                ),
                const SizedBox(height: AppSpace.s3),
                Container(
                  padding: const EdgeInsets.all(AppSpace.s3),
                  decoration: const BoxDecoration(color: AppColors.linen, borderRadius: AppRadius.controlAll),
                  child: Column(
                    children: [
                      _Meta(label: 'Ngân hàng', value: '${_qr!['bankName']}'),
                      _Meta(label: 'Số tài khoản', value: '${_qr!['accountNumber']}'),
                      _Meta(label: 'Số tiền', value: Fmt.vnd(widget.invoice.total)),
                      _Meta(label: 'Nội dung CK', value: '${_qr!['transferContent']}'),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpace.s4),
                FilledButton(
                  onPressed: _confirming ? null : _confirm,
                  child: Text(_confirming ? 'Đang gửi...' : 'Tôi đã chuyển khoản'),
                ),
              ] else ...[
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: AppSpace.s4),
                  child: Column(
                    children: [
                      Text('Không thể tải mã VietQR. Vui lòng thử lại.', style: AppText.caption),
                      const SizedBox(height: AppSpace.s2),
                      OutlinedButton(onPressed: _loadQr, child: const Text('Thử lại')),
                    ],
                  ),
                ),
              ],
            ] else ...[
              Container(
                padding: const EdgeInsets.all(AppSpace.s4),
                decoration: const BoxDecoration(color: AppColors.linen, borderRadius: AppRadius.controlAll),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Quý cư dân vui lòng nộp tiền mặt trực tiếp tại Văn phòng Ban quản lý (Tầng trệt · 08:00 – 17:30).',
                      style: AppText.body,
                    ),
                    const SizedBox(height: AppSpace.s3),
                    _Meta(label: 'Mã hóa đơn', value: widget.invoice.code),
                    _Meta(label: 'Số tiền cần nộp', value: Fmt.vnd(widget.invoice.total)),
                  ],
                ),
              ),
              const SizedBox(height: AppSpace.s4),
              FilledButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text('Đã hiểu'),
              ),
            ],
          ],
        ),
      ),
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
