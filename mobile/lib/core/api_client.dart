import 'dart:convert';
import 'dart:io';

import 'config.dart';

class ApiError implements Exception {
  ApiError(this.statusCode, this.message);
  final int statusCode;
  final String message;

  @override
  String toString() => message;
}

/// HTTP client dùng chung cho App cư dân: tự động gắn Bearer JWT và chuẩn hóa lỗi từ backend.
class ApiClient {
  ApiClient._();
  static final instance = ApiClient._();

  String? token;
  final _http = HttpClient()..connectionTimeout = const Duration(seconds: 6);

  Future<dynamic> get(String path) => _send('GET', path);
  Future<dynamic> post(String path, [Object? body]) => _send('POST', path, body);
  Future<dynamic> put(String path, [Object? body]) => _send('PUT', path, body);
  Future<dynamic> delete(String path) => _send('DELETE', path);

  Future<String> uploadFile(String filePath) async {
    final file = File(filePath);
    final bytes = await file.readAsBytes();
    final filename = file.uri.pathSegments.isNotEmpty ? file.uri.pathSegments.last : 'photo.jpg';
    final boundary = '----kvBoundary${DateTime.now().millisecondsSinceEpoch}';
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api/files/upload');
    final req = await _http.openUrl('POST', uri);
    req.headers.set(HttpHeaders.acceptHeader, 'application/json');
    req.headers.set(HttpHeaders.contentTypeHeader, 'multipart/form-data; boundary=$boundary');
    if (token != null && token!.isNotEmpty) {
      req.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
    }
    req.add(utf8.encode('--$boundary\r\n'));
    req.add(utf8.encode('Content-Disposition: form-data; name="file"; filename="$filename"\r\n'));
    req.add(utf8.encode('Content-Type: application/octet-stream\r\n\r\n'));
    req.add(bytes);
    req.add(utf8.encode('\r\n--$boundary--\r\n'));

    final res = await req.close();
    final text = await res.transform(utf8.decoder).join();
    final decoded = text.isNotEmpty ? _tryDecode(text) : null;
    if (res.statusCode >= 200 && res.statusCode < 300 && decoded is Map && decoded['url'] is String) {
      return decoded['url'] as String;
    }
    final msg = decoded is Map && decoded['message'] is String
        ? decoded['message'] as String
        : 'Tải ảnh thất bại (${res.statusCode})';
    throw ApiError(res.statusCode, msg);
  }

  Future<dynamic> _send(String method, String path, [Object? body]) async {
    final uri = Uri.parse('${AppConfig.apiBaseUrl}/api$path');
    final req = await _http.openUrl(method, uri);
    req.headers.set(HttpHeaders.acceptHeader, 'application/json');
    req.headers.set(HttpHeaders.contentTypeHeader, 'application/json; charset=utf-8');
    if (token != null && token!.isNotEmpty) {
      req.headers.set(HttpHeaders.authorizationHeader, 'Bearer $token');
    }
    if (body != null) {
      req.add(utf8.encode(jsonEncode(body)));
    }
    final res = await req.close();
    final text = await res.transform(utf8.decoder).join();
    final decoded = text.isNotEmpty ? _tryDecode(text) : null;

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return decoded;
    }
    final msg = decoded is Map && decoded['message'] is String
        ? decoded['message'] as String
        : 'Yêu cầu thất bại (${res.statusCode})';
    throw ApiError(res.statusCode, msg);
  }

  dynamic _tryDecode(String raw) {
    try {
      return jsonDecode(raw);
    } catch (_) {
      return raw;
    }
  }
}
