import 'package:flutter/material.dart';

import '../../core/demo_store.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/theme/app_icons.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.room});

  final ChatRoom room;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _input = TextEditingController();
  late final ValueNotifier<List<ChatMessage>> _messages = DemoStore.messages[widget.room.id]!;

  /// Chỉ tin đến sau khi mở phòng mới có hiệu ứng xuất hiện.
  late final int _initialCount = _messages.value.length;

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  void _send() {
    final text = _input.text.trim();
    if (text.isEmpty) return;
    DemoStore.send(widget.room.id, text); // TODO: STOMP publish /app/chat/{roomId}
    _input.clear();
  }

  @override
  Widget build(BuildContext context) {
    final room = widget.room;
    return Scaffold(
      backgroundColor: AppColors.linen,
      appBar: AppBar(
        backgroundColor: AppColors.white,
        shape: const Border(bottom: BorderSide(color: AppColors.sand)),
        titleSpacing: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(room.name, style: AppText.h3),
            Text(room.description, style: AppText.caption),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: ValueListenableBuilder(
              valueListenable: _messages,
              builder: (context, msgs, _) {
                final showSender = room.type == ChatRoomType.floor;
                return ListView.builder(
                  reverse: true,
                  padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s4, AppSpace.s4, AppSpace.s2),
                  itemCount: msgs.length,
                  itemBuilder: (context, ri) {
                    final i = msgs.length - 1 - ri;
                    final m = msgs[i];
                    final prev = i > 0 ? msgs[i - 1] : null;
                    final newDay = prev == null || !DateUtils.isSameDay(prev.at, m.at);
                    final bubble = _Bubble(
                      message: m,
                      showSender:
                          (showSender || m.fromBoard) && !m.mine && (prev?.sender != m.sender || newDay),
                    );
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (newDay) _DaySeparator(date: m.at),
                        i >= _initialCount ? _Arrive(child: bubble) : bubble,
                      ],
                    );
                  },
                );
              },
            ),
          ),
          room.readOnly ? const _ReadOnlyBanner() : _Composer(controller: _input, onSend: _send),
        ],
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.message, required this.showSender});

  final ChatMessage message;
  final bool showSender;

  @override
  Widget build(BuildContext context) {
    final m = message;
    final mine = m.mine;
    final maxWidth = MediaQuery.sizeOf(context).width * 0.78;

    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpace.s2),
      child: Column(
        crossAxisAlignment: mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          if (showSender)
            Padding(
              padding: const EdgeInsets.only(left: 2, bottom: 4, top: AppSpace.s1),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(m.sender, style: AppText.caption.copyWith(color: AppColors.walnut)),
                  if (m.fromBoard) ...[const SizedBox(width: 6), const _BoardTag()],
                ],
              ),
            ),
          ConstrainedBox(
            constraints: BoxConstraints(maxWidth: maxWidth),
            child: Container(
              padding: const EdgeInsets.fromLTRB(AppSpace.s3, 10, AppSpace.s3, 8),
              decoration: BoxDecoration(
                color: mine ? AppColors.espresso : AppColors.white,
                border: mine ? null : Border.all(color: AppColors.sand),
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(AppRadius.card),
                  topRight: const Radius.circular(AppRadius.card),
                  bottomLeft: Radius.circular(mine ? AppRadius.card : 2),
                  bottomRight: Radius.circular(mine ? 2 : AppRadius.card),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    m.content,
                    style: AppText.body.copyWith(color: mine ? AppColors.ivory : AppColors.espresso),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    Fmt.time(m.at),
                    style: AppText.caption.copyWith(
                      fontSize: 11,
                      color: mine ? AppColors.onDarkMuted : AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Nhãn nhỏ cho tin từ ban quản trị: nền gold sáng, chữ espresso đậm (tương phản 10.6:1).
class _BoardTag extends StatelessWidget {
  const _BoardTag();

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
    decoration: BoxDecoration(
      color: AppColors.goldSurface,
      border: Border.all(color: AppColors.goldBorder),
      borderRadius: const BorderRadius.all(Radius.circular(4)),
    ),
    child: Text(
      'BQT',
      style: AppText.caption.copyWith(fontSize: 10, color: AppColors.onGold, fontWeight: FontWeight.w700),
    ),
  );
}

class _DaySeparator extends StatelessWidget {
  const _DaySeparator({required this.date});

  final DateTime date;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final label = DateUtils.isSameDay(date, now)
        ? 'Hôm nay'
        : DateUtils.isSameDay(date, now.subtract(const Duration(days: 1)))
        ? 'Hôm qua'
        : Fmt.date(date);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppSpace.s3),
      child: Row(
        children: [
          const Expanded(child: Divider()),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppSpace.s3),
            child: Text(label, style: AppText.caption),
          ),
          const Expanded(child: Divider()),
        ],
      ),
    );
  }
}

/// Tin mới: trượt lên 6px kèm mờ dần, 200ms.
class _Arrive extends StatefulWidget {
  const _Arrive({required this.child});

  final Widget child;

  @override
  State<_Arrive> createState() => _ArriveState();
}

class _ArriveState extends State<_Arrive> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 200),
  )..forward();
  late final Animation<double> _t = CurvedAnimation(parent: _c, curve: AppMotion.standard);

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
        child: reduced ? child : Transform.translate(offset: Offset(0, 6 * (1 - _t.value)), child: child),
      ),
      child: widget.child,
    );
  }
}

class _Composer extends StatelessWidget {
  const _Composer({required this.controller, required this.onSend});

  final TextEditingController controller;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(
        color: AppColors.white,
        border: Border(top: BorderSide(color: AppColors.sand)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(AppSpace.s3, AppSpace.s2, AppSpace.s2, AppSpace.s2),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: TextField(
                  controller: controller,
                  minLines: 1,
                  maxLines: 4,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: const InputDecoration(
                    hintText: 'Nhập tin nhắn',
                    fillColor: AppColors.ivory,
                    contentPadding: EdgeInsets.symmetric(horizontal: AppSpace.s3, vertical: 12),
                  ),
                  onSubmitted: (_) => onSend(),
                ),
              ),
              const SizedBox(width: AppSpace.s2),
              IconButton.filled(
                tooltip: 'Gửi',
                onPressed: onSend,
                style: IconButton.styleFrom(
                  backgroundColor: AppColors.espresso,
                  foregroundColor: AppColors.ivory,
                  fixedSize: const Size(48, 48),
                  shape: const RoundedRectangleBorder(borderRadius: AppRadius.controlAll),
                ),
                icon: const Icon(AppIcons.send, size: 20),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ReadOnlyBanner extends StatelessWidget {
  const _ReadOnlyBanner();

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(
        color: AppColors.white,
        border: Border(top: BorderSide(color: AppColors.sand)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpace.s4, vertical: AppSpace.s4),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(AppIcons.lock, size: 16, color: AppColors.textSecondary),
              const SizedBox(width: AppSpace.s2),
              Text('Chỉ ban quản trị được gửi tin trong kênh này', style: AppText.bodySecondary),
            ],
          ),
        ),
      ),
    );
  }
}
