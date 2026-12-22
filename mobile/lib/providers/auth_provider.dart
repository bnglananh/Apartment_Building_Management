import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
import '../core/app_store.dart';
import '../core/models.dart';
import '../core/stomp_client.dart';

class AuthUser {
  const AuthUser({
    required this.username,
    required this.fullName,
    required this.roles,
    this.apartmentCode,
    this.householdHead = false,
  });

  final String username;
  final String fullName;
  final List<String> roles;
  final String? apartmentCode;
  final bool householdHead;
}

/// Quản lý trạng thái đăng nhập trực tiếp với Backend `/api/auth/login` (không còn chế độ demo).
class AuthProvider extends ChangeNotifier {
  AuthProvider._();
  static final instance = AuthProvider._();

  AuthUser? _user;
  bool _loading = false;
  String? _error;

  AuthUser? get user => _user;
  bool get isLoggedIn => _user != null;
  bool get loading => _loading;
  String? get error => _error;

  Future<bool> login(String username, String password) async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final data = await ApiClient.instance.post('/auth/login', {
        'username': username.trim(),
        'password': password,
      }) as Map<String, dynamic>;
      final token = data['token'] as String?;
      if (token == null || token.isEmpty) {
        _error = 'Phản hồi đăng nhập không hợp lệ.';
        _loading = false;
        notifyListeners();
        return false;
      }
      ApiClient.instance.token = token;
      await KvStompClient.instance.connect(token);

      final fullName = data['fullName'] as String? ?? username;
      final aptCode = data['apartmentCode'] as String? ?? '';
      final parts = fullName.trim().split(RegExp(r'\s+'));
      AppStore.profile = ResidentProfile(
        fullName: fullName,
        salutation: parts.isNotEmpty ? parts.last : fullName,
        apartmentCode: aptCode,
        building: aptCode.isNotEmpty ? 'Block ${aptCode[0]}' : '',
        phone: data['phone'] as String? ?? '',
      );

      _user = AuthUser(
        username: data['username'] as String? ?? username,
        fullName: fullName,
        roles: (data['roles'] as List?)?.map((e) => e.toString()).toList() ?? const ['RESIDENT'],
        apartmentCode: aptCode,
        householdHead: data['householdHead'] as bool? ?? false,
      );

      await AppStore.loadAll();
      _loading = false;
      notifyListeners();
      return true;
    } on ApiError catch (e) {
      _error = e.message;
      _loading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Không thể kết nối máy chủ Backend. Vui lòng kiểm tra kết nối mạng hoặc địa chỉ API.';
      _loading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    ApiClient.instance.token = null;
    await KvStompClient.instance.disconnect();
    AppStore.clear();
    _user = null;
    notifyListeners();
  }
}
