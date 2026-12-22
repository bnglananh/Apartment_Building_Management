import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';

/// Cấu hình kết nối backend cho App Flutter.
/// Có thể ghi đè khi chạy: `flutter run --dart-define=API_BASE_URL=http://192.168.1.10:8080`
abstract final class AppConfig {
  static const _envBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: '');

  static String get apiBaseUrl {
    if (_envBaseUrl.isNotEmpty) return _envBaseUrl;
    if (!kIsWeb && Platform.isAndroid) return 'http://10.0.2.2:8080';
    return 'http://localhost:8080';
  }

  static String get wsUrl {
    final base = apiBaseUrl.replaceFirst('https://', 'wss://').replaceFirst('http://', 'ws://');
    return '$base/ws';
  }
}
