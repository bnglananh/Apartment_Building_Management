import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
import '../core/demo_store.dart';
import '../core/models.dart';
import '../core/stomp_client.dart';

/// Theo dõi số thông báo chưa đọc và đồng bộ thông báo realtime qua STOMP `/user/queue/notifications`.
class NotificationProvider extends ChangeNotifier {
  VoidCallback? _unsub;
  int _unreadCount = DemoStore.unreadCount;

  int get unreadCount => _unreadCount;

  void startListening() {
    _unsub?.call();
    _unsub = KvStompClient.instance.subscribe('/user/queue/notifications', (payload) {
      if (payload is Map<String, dynamic>) {
        final n = UserNotification(
          id: '${payload['id'] ?? DateTime.now().millisecondsSinceEpoch}',
          title: payload['title'] as String? ?? 'Thông báo mới',
          body: payload['body'] as String? ?? '',
          kind: _parseKind(payload['notifType'] as String?),
          at: DateTime.now(),
          read: false,
        );
        DemoStore.notifications.value = [n, ...DemoStore.notifications.value];
        _unreadCount++;
        notifyListeners();
      }
    });
  }

  Future<void> refreshUnreadCount() async {
    try {
      final res = await ApiClient.instance.get('/notifications/my/unread-count');
      if (res is Map && res['count'] is num) {
        _unreadCount = (res['count'] as num).toInt();
        notifyListeners();
      }
    } catch (_) {
      _unreadCount = DemoStore.unreadCount;
      notifyListeners();
    }
  }

  Future<void> markAllRead() async {
    DemoStore.markAllRead();
    _unreadCount = 0;
    notifyListeners();
    try {
      await ApiClient.instance.post('/notifications/my/read-all');
    } catch (_) {}
  }

  NotificationKind _parseKind(String? raw) {
    return switch (raw?.toUpperCase()) {
      'INVOICE' || 'PAYMENT' => NotificationKind.invoice,
      'REQUEST' => NotificationKind.request,
      'VEHICLE' => NotificationKind.vehicle,
      'DECLARATION' => NotificationKind.declaration,
      'SURVEY' => NotificationKind.survey,
      'ELECTION' => NotificationKind.election,
      _ => NotificationKind.guest,
    };
  }

  @override
  void dispose() {
    _unsub?.call();
    super.dispose();
  }
}
