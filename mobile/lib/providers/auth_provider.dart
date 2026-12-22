import 'package:flutter/foundation.dart';

import '../core/api_client.dart';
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

/// Quản lý trạng thái đăng nhập: gọi `/api/auth/login` và tự fallback demo nếu backend chưa chạy.
class AuthProvider extends ChangeNotifier {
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
      if (token != null) {
        ApiClient.instance.token = token;
        await KvStompClient.instance.connect(token);
      }
      _user = AuthUser(
        username: data['username'] as String? ?? username,
        fullName: data['fullName'] as String? ?? 'Nguyễn Văn Minh',
        roles: (data['roles'] as List?)?.map((e) => e.toString()).toList() ?? const ['RESIDENT'],
        apartmentCode: data['apartmentCode'] as String?,
        householdHead: data['householdHead'] as bool? ?? false,
      );
      _loading = false;
      notifyListeners();
      return true;
    } on ApiError catch (e) {
      if (e.statusCode == 401 || e.statusCode == 403) {
        _error = e.message;
        _loading = false;
        notifyListeners();
        return false;
      }
      return _loginDemo(username);
    } catch (_) {
      return _loginDemo(username);
    }
  }

  bool _loginDemo(String username) {
    _user = AuthUser(
      username: username.trim(),
      fullName: 'Nguyễn Văn Minh',
      roles: const ['RESIDENT'],
      apartmentCode: 'A-05.03',
      householdHead: true,
    );
    _loading = false;
    notifyListeners();
    return true;
  }

  Future<void> logout() async {
    ApiClient.instance.token = null;
    await KvStompClient.instance.disconnect();
    _user = null;
    notifyListeners();
  }
}
