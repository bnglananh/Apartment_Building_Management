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
import 'chat_screen.dart';

IconData roomIcon(ChatRoomType t) => switch (t) {
  ChatRoomType.building => AppIcons.channel,
  ChatRoomType.floor => AppIcons.floor,
  ChatRoomType.support => AppIcons.support,
};

void openChatRoom(BuildContext context, ChatRoom room) =>
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => ChatScreen(room: room)));

/// Tab Cộng đồng: danh sách phòng chat cư dân được phép vào.
class ChatRoomsScreen extends StatelessWidget {
  const ChatRoomsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(AppSpace.s4, AppSpace.s6, AppSpace.s4, AppSpace.s6),
        children: [
          const PageTitle('Cộng đồng', subtitle: 'Kênh tòa nhà, nhóm tầng và nhắn tin với ban quản lý.'),
          const SizedBox(height: AppSpace.s6),
          for (var i = 0; i < DemoStore.rooms.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpace.s3),
              child: StaggerIn(
                index: i,
                child: _RoomTile(room: DemoStore.rooms[i]),
              ),
            ),
        ],
      ),
    );
  }
}

class _RoomTile extends StatelessWidget {
  const _RoomTile({required this.room});

  final ChatRoom room;

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder(
      valueListenable: DemoStore.messages[room.id]!,
      builder: (context, msgs, _) {
        final last = msgs.isEmpty ? null : msgs.last;
        return SectionCard(
          onTap: () => openChatRoom(context, room),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: const BoxDecoration(color: AppColors.linen, borderRadius: AppRadius.controlAll),
                child: Icon(roomIcon(room.type), size: 22, color: AppColors.walnut),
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
                            room.name,
                            style: AppText.h3,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (last != null) Text(_when(last.at), style: AppText.caption),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            last == null ? room.description : '${last.mine ? 'Bạn: ' : ''}${last.content}',
                            style: AppText.bodySecondary,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (room.unread > 0) ...[
                          const SizedBox(width: AppSpace.s2),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(
                              color: AppColors.goldSurface,
                              border: Border.all(color: AppColors.goldBorder),
                              borderRadius: const BorderRadius.all(Radius.circular(9)),
                            ),
                            child: Text(
                              '${room.unread}',
                              style: AppText.caption.copyWith(
                                color: AppColors.onGold,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                        if (room.readOnly) ...[
                          const SizedBox(width: AppSpace.s2),
                          const Icon(AppIcons.lock, size: 14, color: AppColors.textSecondary),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  static String _when(DateTime at) {
    final now = DateTime.now();
    if (DateUtils.isSameDay(at, now)) return Fmt.time(at);
    if (DateUtils.isSameDay(at, now.subtract(const Duration(days: 1)))) return 'Hôm qua';
    return '${at.day.toString().padLeft(2, '0')}/${at.month.toString().padLeft(2, '0')}';
  }
}
