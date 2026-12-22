import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
import '../core/app_store.dart';

/// Theo dõi số thông báo chưa đọc và đồng bộ trực tiếp với Backend.
class NotificationProvider extends ChangeNotifier {
  int get unreadCount => AppStore.unreadCount;

  Future<void> refreshUnreadCount() async {
    await AppStore.loadNotifications();
    notifyListeners();
  }

  Future<void> markAllRead() async {
    AppStore.markAllRead();
    notifyListeners();
    try {
      await ApiClient.instance.post('/notifications/my/read-all');
    } catch (_) {}
  }
}
