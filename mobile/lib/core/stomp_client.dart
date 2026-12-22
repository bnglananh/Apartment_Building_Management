import 'dart:convert';
import 'dart:io';

import 'config.dart';

typedef StompMessageCallback = void Function(dynamic payload);

/// Client STOMP 1.2 gọn nhẹ qua WebSocket chuẩn cho chat & thông báo realtime.
class KvStompClient {
  KvStompClient._();
  static final instance = KvStompClient._();

  WebSocket? _socket;
  bool _connected = false;
  int _subSeq = 0;
  final Map<String, ({String id, StompMessageCallback cb})> _subs = {};

  bool get isConnected => _connected;

  Future<void> connect(String token) async {
    if (_socket != null) return;
    try {
      _socket = await WebSocket.connect(AppConfig.wsUrl);
      _socket!.listen(
        _onData,
        onDone: () {
          _connected = false;
          _socket = null;
        },
        onError: (_) {
          _connected = false;
          _socket = null;
        },
      );
      _sendFrame('CONNECT', {
        'accept-version': '1.2',
        'Authorization': 'Bearer $token',
      });
    } catch (_) {
      _connected = false;
      _socket = null;
    }
  }

  void Function() subscribe(String destination, StompMessageCallback cb) {
    final id = 'sub-${++_subSeq}';
    _subs[destination] = (id: id, cb: cb);
    if (_connected) {
      _sendFrame('SUBSCRIBE', {'id': id, 'destination': destination});
    }
    return () {
      _subs.remove(destination);
      if (_connected) {
        _sendFrame('UNSUBSCRIBE', {'id': id});
      }
    };
  }

  void send(String destination, Object payload) {
    if (!_connected) return;
    _sendFrame(
      'SEND',
      {'destination': destination, 'content-type': 'application/json'},
      jsonEncode(payload),
    );
  }

  Future<void> disconnect() async {
    if (_socket != null) {
      try {
        _sendFrame('DISCONNECT', {});
      } catch (_) {}
      await _socket!.close();
      _socket = null;
      _connected = false;
    }
  }

  void _onData(dynamic data) {
    final raw = data.toString();
    final splitIdx = raw.indexOf('\n\n');
    if (splitIdx < 0) return;
    final headerLines = raw.substring(0, splitIdx).split('\n');
    final cmd = headerLines.first.trim();
    final headers = <String, String>{};
    for (var i = 1; i < headerLines.length; i++) {
      final sep = headerLines[i].indexOf(':');
      if (sep > 0) {
        headers[headerLines[i].substring(0, sep).trim()] = headerLines[i].substring(sep + 1).trim();
      }
    }
    if (cmd == 'CONNECTED') {
      _connected = true;
      for (final entry in _subs.entries) {
        _sendFrame('SUBSCRIBE', {'id': entry.value.id, 'destination': entry.key});
      }
    } else if (cmd == 'MESSAGE') {
      final dest = headers['destination'];
      final sub = dest != null ? _subs[dest] : null;
      if (sub != null) {
        final body = raw.substring(splitIdx + 2).replaceAll('\x00', '');
        try {
          sub.cb(jsonDecode(body));
        } catch (_) {
          sub.cb(body);
        }
      }
    }
  }

  void _sendFrame(String command, Map<String, String> headers, [String body = '']) {
    if (_socket == null) return;
    final h = headers.entries.map((e) => '${e.key}:${e.value}').join('\n');
    _socket!.add('$command\n$h\n\n$body\x00');
  }
}
