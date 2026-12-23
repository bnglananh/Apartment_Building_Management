import 'dart:convert';
import 'package:flutter/foundation.dart';

import 'api_client.dart';
import 'models.dart';
import 'stomp_client.dart';

/// Store dữ liệu thật cho App cư dân, kết nối trực tiếp Backend Spring Boot (/api/**) & STOMP (/ws).
/// Không còn dữ liệu mock/demo.
abstract final class AppStore {
  static ResidentProfile profile = const ResidentProfile(
    fullName: '',
    salutation: 'cư dân',
    apartmentCode: '',
    building: '',
    phone: '',
  );

  static List<Invoice> invoices = [];
  static List<Announcement> announcements = [];
  static final requests = ValueNotifier<List<MaintenanceRequest>>([]);
  static List<Amenity> amenities = [];
  static final bookings = ValueNotifier<List<AmenityBooking>>([]);
  static List<ChatRoom> rooms = [];
  static final messages = <String, ValueNotifier<List<ChatMessage>>>{};
  static final vehicles = ValueNotifier<List<Vehicle>>([]);
  static final guests = ValueNotifier<List<Guest>>([]);
  static List<Survey> surveys = [];
  static final surveyResponses = ValueNotifier<Map<String, DateTime>>({});

  static DeclarationCampaign declarationCampaign = DeclarationCampaign(
    title: 'Đợt kê khai nhân khẩu',
    description: 'Cập nhật danh sách nhân khẩu đang cư trú tại căn hộ.',
    openFrom: DateTime.now(),
    openTo: DateTime.now().add(const Duration(days: 30)),
  );
  static List<HouseholdMember> household = [];
  static final declarationHistory = ValueNotifier<List<DeclarationSubmission>>([]);
  static final currentDeclaration = ValueNotifier<DeclarationSubmission?>(null);

  static Election election = Election(
    title: 'Bầu ban quản trị',
    description: '',
    seats: 3,
    startAt: DateTime.now(),
    endAt: DateTime.now().add(const Duration(days: 1)),
    candidates: const [],
  );
  static final votes = ValueNotifier<Map<String, int>>({});
  static final totalBallots = ValueNotifier<int>(0);
  static int totalApartments = 224;
  static final myBallot = ValueNotifier<Set<String>?>(null);

  static final notifications = ValueNotifier<List<UserNotification>>([]);
  static int get unreadCount => notifications.value.where((n) => !n.read).length;

  static int? _activeCampaignId;
  static int? _activeElectionId;
  static final _requestIds = <String, int>{};
  static final _invoiceIds = <String, int>{};
  static final _bookingIds = <String, int>{};
  static final _surveyOptionIds = <String, Map<String, int>>{};
  static final _unsubs = <void Function()>[];

  static String _bookingKey(AmenityBooking b) =>
      '${b.amenity.id}_${b.date.year}-${b.date.month}-${b.date.day}_${b.startHour}';

  static void clear() {
    for (final u in _unsubs) {
      u();
    }
    _unsubs.clear();
    _activeCampaignId = null;
    _activeElectionId = null;
    _requestIds.clear();
    _invoiceIds.clear();
    _bookingIds.clear();
    invoices = [];
    announcements = [];
    requests.value = [];
    amenities = [];
    bookings.value = [];
    rooms = [];
    messages.clear();
    vehicles.value = [];
    guests.value = [];
    surveys = [];
    surveyResponses.value = {};
    household = [];
    declarationHistory.value = [];
    currentDeclaration.value = null;
    votes.value = {};
    totalBallots.value = 0;
    myBallot.value = null;
    notifications.value = [];
  }

  static Future<void> loadAll() async {
    await Future.wait([
      _safe(loadInvoices),
      _safe(loadAnnouncements),
      _safe(loadRequests),
      _safe(loadAmenities).then((_) => _safe(loadBookings)),
      _safe(loadChat),
      _safe(loadVehicles),
      _safe(loadGuests),
      _safe(loadSurveys),
      _safe(loadDeclaration),
      _safe(loadElections),
      _safe(loadNotifications),
    ]);
    _setupRealtime();
  }

  static Future<void> _safe(Future<void> Function() fn) async {
    try {
      await fn();
    } catch (_) {}
  }

  static void _setupRealtime() {
    for (final u in _unsubs) {
      u();
    }
    _unsubs.clear();

    _unsubs.add(
      KvStompClient.instance.subscribe('/user/queue/notifications', (payload) {
        if (payload is Map<String, dynamic>) {
          final n = UserNotification(
            id: '${payload['id'] ?? DateTime.now().millisecondsSinceEpoch}',
            kind: _parseNotifKind(payload['notifType'] as String?),
            title: payload['title'] as String? ?? 'Thông báo mới',
            body: payload['body'] as String? ?? '',
            at: DateTime.now(),
            read: false,
          );
          notifications.value = [n, ...notifications.value];
        }
      }),
    );

    if (_activeElectionId != null) {
      _unsubs.add(
        KvStompClient.instance.subscribe('/topic/elections/$_activeElectionId', (payload) {
          if (payload is Map<String, dynamic>) {
            if (payload['totalBallots'] is num) {
              totalBallots.value = (payload['totalBallots'] as num).toInt();
            }
            if (payload['votes'] is Map) {
              final raw = payload['votes'] as Map;
              votes.value = {for (final e in raw.entries) '${e.key}': (e.value as num).toInt()};
            }
          }
        }),
      );
    }

    for (final r in rooms) {
      _unsubs.add(
        KvStompClient.instance.subscribe('/topic/rooms/${r.id}', (payload) {
          if (payload is Map<String, dynamic>) {
            final notifier = messages[r.id];
            if (notifier == null) return;
            notifier.value = [
              ...notifier.value,
              ChatMessage(
                sender: payload['senderName'] as String? ?? 'Cư dân',
                content: payload['content'] as String? ?? '',
                at: _parseDate(payload['createdAt']) ?? DateTime.now(),
                mine: (payload['senderName'] as String?) == profile.fullName,
                fromBoard: payload['fromBoardOrAdmin'] == true,
              ),
            ];
          }
        }),
      );
    }
  }

  // ── LOADERS ──

  static Future<void> loadInvoices() async {
    final data = await ApiClient.instance.get('/invoices/my') as List;
    _invoiceIds.clear();
    invoices = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      final id = (m['id'] as num).toInt();
      final code = 'HD-${id.toString().padLeft(4, '0')}';
      _invoiceIds[code] = id;
      final parts = '${m['billingPeriod']}'.split('-');
      final period = DateTime(
        int.tryParse(parts[0]) ?? DateTime.now().year,
        int.tryParse(parts.length > 1 ? parts[1] : '1') ?? 1,
      );
      final items = (m['items'] as List? ?? []).map((it) {
        final im = it as Map<String, dynamic>;
        return InvoiceItem(
          name: im['feeName'] as String? ?? '',
          detail: im['description'] as String? ?? '',
          amount: (im['amount'] as num? ?? 0).round(),
        );
      }).toList();
      return Invoice(
        code: code,
        period: period,
        dueDate: _parseDate(m['dueDate']) ?? DateTime.now(),
        status: _parseInvoiceStatus(m['status'] as String?),
        paidAt: _parseDate(m['paidAt']),
        items: items,
      );
    }).toList();
  }

  static Future<void> loadAnnouncements() async {
    final data = await ApiClient.instance.get('/announcements/my') as List;
    announcements = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      final content = m['content'] as String? ?? '';
      return Announcement(
        title: m['title'] as String? ?? '',
        summary: content.length > 110 ? '${content.substring(0, 110)}…' : content,
        body: content,
        publishedAt: _parseDate(m['createdAt']) ?? DateTime.now(),
        important: m['pinned'] == true,
      );
    }).toList();
  }

  static Future<void> loadRequests() async {
    final data = await ApiClient.instance.get('/requests/my') as List;
    _requestIds.clear();
    requests.value = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      final id = (m['id'] as num).toInt();
      final code = 'PA-${id.toString().padLeft(4, '0')}';
      _requestIds[code] = id;
      final st = _parseRequestStatus(m['status'] as String?);
      final created = _parseDate(m['createdAt']) ?? DateTime.now();
      return MaintenanceRequest(
        code: code,
        title: m['title'] as String? ?? '',
        description: m['description'] as String? ?? '',
        category: _parseCategory(m['category'] as String?),
        imagePaths: (m['images'] as List? ?? []).map((e) => '$e').toList(),
        assignee: m['assigneeName'] as String?,
        rating: (m['rating'] as num?)?.toInt(),
        history: [
          RequestEvent(RequestStatus.newly, created),
          if (st != RequestStatus.newly)
            RequestEvent(st, _parseDate(m['completedAt']) ?? DateTime.now()),
        ],
      );
    }).toList();
  }

  static Future<void> loadAmenities() async {
    final data = await ApiClient.instance.get('/amenities?activeOnly=true') as List;
    amenities = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      final open = int.tryParse('${m['openTime']}'.split(':').first) ?? 6;
      final close = int.tryParse('${m['closeTime']}'.split(':').first) ?? 22;
      return Amenity(
        id: '${m['id']}',
        name: m['name'] as String? ?? '',
        location: m['location'] as String? ?? '',
        openHour: open,
        closeHour: close,
        maxHours: (m['maxHoursPerBooking'] as num? ?? 2).toInt(),
        pricePerHour: (m['pricePerHour'] as num? ?? 0).round(),
      );
    }).toList();
  }

  static Future<void> loadBookings() async {
    final data = await ApiClient.instance.get('/amenities/bookings/my') as List;
    _bookingIds.clear();
    final active = <AmenityBooking>[];
    for (final raw in data) {
      final m = raw as Map<String, dynamic>;
      if (m['status'] == 'CANCELLED') continue;
      final amId = '${m['amenityId']}';
      final am = amenities.where((a) => a.id == amId).firstOrNull ??
          Amenity(
            id: amId,
            name: m['amenityName'] as String? ?? 'Tiện ích',
            location: '',
            openHour: 6,
            closeHour: 22,
            maxHours: 2,
            pricePerHour: 0,
          );
      final start = int.tryParse('${m['startTime']}'.split(':').first) ?? 8;
      final end = int.tryParse('${m['endTime']}'.split(':').first) ?? 10;
      final b = AmenityBooking(
        amenity: am,
        date: _parseDate(m['bookingDate']) ?? DateTime.now(),
        startHour: start,
        endHour: end,
      );
      _bookingIds[_bookingKey(b)] = (m['id'] as num).toInt();
      active.add(b);
    }
    bookings.value = active;
  }

  static Future<void> loadChat() async {
    final data = await ApiClient.instance.get('/chat/rooms') as List;
    rooms = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      final typeStr = (m['roomType'] as String? ?? 'SUPPORT').toUpperCase();
      final type = switch (typeStr) {
        'BUILDING' => ChatRoomType.building,
        'FLOOR' => ChatRoomType.floor,
        _ => ChatRoomType.support,
      };
      return ChatRoom(
        id: '${m['id']}',
        name: m['name'] as String? ?? 'Phòng chat',
        description: type == ChatRoomType.building
            ? 'Kênh thông báo một chiều của tòa nhà'
            : type == ChatRoomType.floor
                ? 'Nhóm cư dân cùng tầng'
                : 'Trao đổi trực tiếp với Ban quản lý',
        type: type,
        unread: 0,
      );
    }).toList();

    for (final r in rooms) {
      final msgs = await ApiClient.instance.get('/chat/rooms/${r.id}/messages') as List;
      final parsed = msgs.map((raw) {
        final m = raw as Map<String, dynamic>;
        return ChatMessage(
          sender: m['senderName'] as String? ?? '',
          content: m['content'] as String? ?? '',
          at: _parseDate(m['createdAt']) ?? DateTime.now(),
          mine: (m['senderName'] as String?) == profile.fullName,
          fromBoard: m['fromBoardOrAdmin'] == true,
        );
      }).toList();
      final existing = messages[r.id];
      if (existing != null) {
        existing.value = parsed;
      } else {
        messages[r.id] = ValueNotifier<List<ChatMessage>>(parsed);
      }
    }
  }

  static Future<void> loadVehicles() async {
    final data = await ApiClient.instance.get('/vehicles/my') as List;
    vehicles.value = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      return Vehicle(
        id: '${m['id']}',
        type: _parseVehicleType(m['vehicleType'] as String?),
        plate: m['plateNumber'] as String?,
        brand: m['brand'] as String? ?? '',
        color: m['color'] as String? ?? '',
        cardNumber: m['cardNumber'] as String?,
        status: _parseVehicleStatus(m['status'] as String?),
        rejectReason: m['rejectReason'] as String?,
        registeredAt: _parseDate(m['createdAt']) ?? DateTime.now(),
      );
    }).toList();
  }

  static Future<void> loadGuests() async {
    final data = await ApiClient.instance.get('/guests/my') as List;
    guests.value = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      return Guest(
        id: '${m['id']}',
        name: m['fullName'] as String? ?? '',
        phone: m['phone'] as String? ?? '',
        visitDate: _parseDate(m['visitDate']) ?? DateTime.now(),
        status: _parseGuestStatus(m['status'] as String?),
        idNumber: m['idNumber'] as String?,
        plate: m['plateNumber'] as String?,
        note: m['note'] as String?,
        checkInAt: _parseDate(m['checkInAt']),
        checkOutAt: _parseDate(m['checkOutAt']),
      );
    }).toList();
  }

  static Future<void> loadSurveys() async {
    final data = await ApiClient.instance.get('/surveys') as List;
    final answered = <String, DateTime>{};
    _surveyOptionIds.clear();
    surveys = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      final id = '${m['id']}';
      if (m['answeredByMe'] == true) answered[id] = DateTime.now();
      final qs = (m['questions'] as List? ?? []).map((qRaw) {
        final q = qRaw as Map<String, dynamic>;
        final qId = '${q['id']}';
        final optMap = <String, int>{};
        for (final o in (q['options'] as List? ?? [])) {
          final om = o as Map<String, dynamic>;
          final content = om['content'] as String? ?? '';
          if (om['id'] is num) optMap[content] = (om['id'] as num).toInt();
        }
        _surveyOptionIds[qId] = optMap;
        final typeStr = (q['questionType'] as String? ?? 'SINGLE').toUpperCase();
        return SurveyQuestion(
          id: qId,
          text: q['content'] as String? ?? '',
          type: typeStr == 'MULTIPLE'
              ? QuestionType.multiple
              : typeStr == 'TEXT'
                  ? QuestionType.text
                  : QuestionType.single,
          required: q['required'] == true,
          options: optMap.keys.toList(),
        );
      }).toList();
      return Survey(
        id: id,
        title: m['title'] as String? ?? '',
        description: m['description'] as String? ?? '',
        deadline: _parseDate(m['endAt']) ?? DateTime.now().add(const Duration(days: 7)),
        responses: (m['responseCount'] as num? ?? 0).toInt(),
        anonymous: m['anonymous'] == true,
        questions: qs,
      );
    }).toList();
    surveyResponses.value = answered;
  }

  static Future<void> loadDeclaration() async {
    final residents = await ApiClient.instance.get('/residents/my') as List;
    household = residents.map((raw) {
      final m = raw as Map<String, dynamic>;
      return HouseholdMember(
        id: '${m['id']}',
        fullName: m['fullName'] as String? ?? '',
        birthDate: _parseDate(m['dateOfBirth']) ?? DateTime(1990, 1, 1),
        relation: _parseRelation(m['relation'] as String?, m['householdHead'] == true),
        idNumber: m['idNumber'] as String?,
      );
    }).toList();

    final camps = await ApiClient.instance.get('/declarations/campaigns') as List;
    if (camps.isEmpty) return;
    final c = camps.first as Map<String, dynamic>;
    _activeCampaignId = (c['id'] as num).toInt();
    declarationCampaign = DeclarationCampaign(
      title: c['title'] as String? ?? '',
      description: c['description'] as String? ?? '',
      openFrom: _parseDate(c['startDate']) ?? DateTime.now(),
      openTo: _parseDate(c['endDate']) ?? DateTime.now().add(const Duration(days: 30)),
    );
    final mySub = await ApiClient.instance.get('/declarations/campaigns/$_activeCampaignId/my');
    if (mySub is Map<String, dynamic>) {
      final parsedMembers = <HouseholdMember>[];
      try {
        final list = jsonDecode(mySub['payload'] as String? ?? '[]') as List;
        for (var i = 0; i < list.length; i++) {
          final item = list[i] as Map<String, dynamic>;
          parsedMembers.add(
            HouseholdMember(
              id: '${item['id'] ?? 'm$i'}',
              fullName: item['fullName'] as String? ?? '',
              birthDate: _parseDate(item['dateOfBirth']) ?? DateTime(1990, 1, 1),
              relation: _parseRelation(item['relation'] as String?, item['householdHead'] == true),
              idNumber: item['idNumber'] as String?,
            ),
          );
        }
      } catch (_) {}
      currentDeclaration.value = DeclarationSubmission(
        period: declarationCampaign.title,
        members: parsedMembers.isNotEmpty ? parsedMembers : household,
        phone: mySub['contactPhone'] as String? ?? profile.phone,
        note: mySub['note'] as String?,
        status: _parseDeclStatus(mySub['status'] as String?),
        submittedAt: _parseDate(mySub['updatedAt']) ?? DateTime.now(),
        reviewNote: mySub['reviewNote'] as String?,
      );
    }
  }

  static Future<void> loadElections() async {
    final data = await ApiClient.instance.get('/elections') as List;
    if (data.isEmpty) return;
    final e = data.first as Map<String, dynamic>;
    _activeElectionId = (e['id'] as num).toInt();
    final cands = (e['candidates'] as List? ?? []).map((raw) {
      final c = raw as Map<String, dynamic>;
      return Candidate(
        id: '${c['id']}',
        name: c['fullName'] as String? ?? '',
        apartment: c['apartmentCode'] as String? ?? '',
        bio: c['bio'] as String? ?? '',
      );
    }).toList();
    election = Election(
      title: e['title'] as String? ?? '',
      description: e['description'] as String? ?? '',
      seats: (e['seats'] as num? ?? 3).toInt(),
      startAt: _parseDate(e['startAt']) ?? DateTime.now(),
      endAt: _parseDate(e['endAt']) ?? DateTime.now().add(const Duration(days: 1)),
      candidates: cands,
    );
    votes.value = {
      for (final raw in (e['candidates'] as List? ?? []))
        '${(raw as Map<String, dynamic>)['id']}': ((raw['votes'] as num?) ?? 0).toInt(),
    };
    totalBallots.value = (e['totalBallots'] as num? ?? 0).toInt();
    myBallot.value = e['votedByMyApartment'] == true ? {'voted'} : null;
  }

  static Future<void> loadNotifications() async {
    final data = await ApiClient.instance.get('/notifications/my') as List;
    notifications.value = data.map((raw) {
      final m = raw as Map<String, dynamic>;
      return UserNotification(
        id: '${m['id']}',
        kind: _parseNotifKind(m['notifType'] as String?),
        title: m['title'] as String? ?? '',
        body: m['body'] as String? ?? '',
        at: _parseDate(m['createdAt']) ?? DateTime.now(),
        read: m['read'] == true,
      );
    }).toList();
  }

  // ── MUTATIONS (GỌI API THẬT) ──

  static Future<Map<String, dynamic>> createVietQr(String invoiceCode) async {
    final id = _invoiceIds[invoiceCode];
    if (id == null) throw Exception('Không tìm thấy mã hóa đơn');
    final res = await ApiClient.instance.post('/payments/vietqr/$id', {});
    return Map<String, dynamic>.from(res as Map);
  }

  static Future<void> confirmVietQr(String invoiceCode) async {
    final id = _invoiceIds[invoiceCode];
    if (id == null) return;
    await ApiClient.instance.post('/payments/vietqr/$id/confirm', {});
    await loadInvoices();
  }

  static void addRequest({
    required String title,
    required String description,
    required RequestCategory category,
    required List<String> imagePaths,
  }) {
    () async {
      final uploadedUrls = <String>[];
      for (final path in imagePaths) {
        if (path.startsWith('/uploads/') || path.startsWith('http')) {
          uploadedUrls.add(path);
        } else {
          try {
            uploadedUrls.add(await ApiClient.instance.uploadFile(path));
          } catch (_) {
            // bỏ qua ảnh lỗi upload
          }
        }
      }
      await ApiClient.instance.post('/requests', {
        'title': title,
        'description': description,
        'category': category.label,
        'images': uploadedUrls,
      });
      await loadRequests();
    }();
  }

  static void updateRequest(MaintenanceRequest updated) {
    final id = _requestIds[updated.code];
    if (id == null) return;
    if (updated.rating != null) {
      ApiClient.instance.put('/requests/$id/rate', {'rating': updated.rating}).then((_) => loadRequests());
    } else if (updated.status == RequestStatus.cancelled) {
      ApiClient.instance.put('/requests/$id/cancel').then((_) => loadRequests());
    }
  }

  static Set<int> takenHours(Amenity a, DateTime day) {
    final set = <int>{};
    for (final b in bookings.value) {
      if (b.amenity.id == a.id && _sameDay(b.date, day)) {
        for (var h = b.startHour; h < b.endHour; h++) {
          set.add(h);
        }
      }
    }
    return set;
  }

  static void addBooking(AmenityBooking b) {
    final dateStr =
        '${b.date.year}-${b.date.month.toString().padLeft(2, '0')}-${b.date.day.toString().padLeft(2, '0')}';
    final startStr = '${b.startHour.toString().padLeft(2, '0')}:00:00';
    final endStr = '${b.endHour.toString().padLeft(2, '0')}:00:00';
    ApiClient.instance.post('/amenities/bookings', {
      'amenityId': int.tryParse(b.amenity.id),
      'bookingDate': dateStr,
      'startTime': startStr,
      'endTime': endStr,
    }).then((_) => loadBookings());
  }

  static void cancelBooking(AmenityBooking b) {
    final id = _bookingIds[_bookingKey(b)];
    if (id != null) {
      ApiClient.instance.put('/amenities/bookings/$id/cancel').then((_) => loadBookings());
    }
  }

  static void send(String roomId, String content) {
    ApiClient.instance.post('/chat/rooms/$roomId/messages', {'content': content}).then((_) => loadChat());
  }

  static void vote(Set<String> candidateIds) {
    if (_activeElectionId == null) return;
    ApiClient.instance.post('/elections/$_activeElectionId/vote', {
      'candidateIds': candidateIds.map(int.parse).toList(),
    }).then((_) => loadElections());
  }

  static void simulateIncomingBallot(int seed) {
    loadElections();
  }

  static void addVehicle({
    required VehicleType type,
    required String? plate,
    required String brand,
    required String color,
  }) {
    final backendType = switch (type) {
      VehicleType.car => 'CAR',
      VehicleType.bicycle => 'BICYCLE',
      VehicleType.electricBike => 'ELECTRIC_BIKE',
      VehicleType.motorbike => 'MOTORBIKE',
    };
    ApiClient.instance.post('/vehicles', {
      'vehicleType': backendType,
      'plateNumber': plate ?? '',
      'brand': brand,
      'color': color,
      'ownerName': profile.fullName,
    }).then((_) => loadVehicles());
  }

  static void removeVehicle(Vehicle v) {
    ApiClient.instance.delete('/vehicles/${v.id}').then((_) => loadVehicles());
  }

  static void addGuest({
    required String name,
    required String phone,
    required DateTime visitDate,
    String? idNumber,
    String? plate,
    String? note,
  }) {
    final dateStr =
        '${visitDate.year}-${visitDate.month.toString().padLeft(2, '0')}-${visitDate.day.toString().padLeft(2, '0')}';
    ApiClient.instance.post('/guests', {
      'fullName': name,
      'phone': phone,
      'idNumber': idNumber,
      'plateNumber': plate,
      'visitDate': dateStr,
      'note': note,
    }).then((_) => loadGuests());
  }

  static void cancelGuest(Guest g) {
    ApiClient.instance.put('/guests/${g.id}/cancel').then((_) => loadGuests());
  }

  static void submitSurvey(String surveyId, Map<String, Object> answers) {
    final payload = <Map<String, dynamic>>[];
    for (final e in answers.entries) {
      final qId = int.tryParse(e.key);
      if (qId == null) continue;
      final val = e.value;
      if (val is String) {
        final optId = _surveyOptionIds[e.key]?[val];
        if (optId != null) {
          payload.add({'questionId': qId, 'optionIds': [optId]});
        } else if (val.trim().isNotEmpty) {
          payload.add({'questionId': qId, 'textAnswer': val.trim()});
        }
      } else if (val is List) {
        final optIds = val
            .map((lbl) => _surveyOptionIds[e.key]?['$lbl'])
            .whereType<int>()
            .toList();
        if (optIds.isNotEmpty) {
          payload.add({'questionId': qId, 'optionIds': optIds});
        }
      }
    }
    surveyResponses.value = {...surveyResponses.value, surveyId: DateTime.now()};
    if (payload.isNotEmpty) {
      ApiClient.instance.post('/surveys/$surveyId/responses', {'answers': payload}).then((_) => loadSurveys());
    }
  }

  static void submitDeclaration(List<HouseholdMember> members, String phone, String? note) {
    if (_activeCampaignId == null) return;
    final payload = members
        .map((m) => {
              'id': int.tryParse(m.id),
              'fullName': m.fullName,
              'dateOfBirth':
                  '${m.birthDate.year}-${m.birthDate.month.toString().padLeft(2, '0')}-${m.birthDate.day.toString().padLeft(2, '0')}',
              'gender': null,
              'idNumber': m.idNumber,
              'relation': m.relation.label,
              'householdHead': m.relation == Relation.owner,
            })
        .toList();
    ApiClient.instance.post('/declarations/campaigns/$_activeCampaignId/submit', {
      'members': payload,
      'contactPhone': phone,
      'note': note,
    }).then((_) => loadDeclaration());
  }

  static void markRead(String id) {
    notifications.value = [for (final n in notifications.value) n.id == id ? n.markRead() : n];
    ApiClient.instance.put('/notifications/$id/read');
  }

  static void markAllRead() {
    notifications.value = [for (final n in notifications.value) n.markRead()];
    ApiClient.instance.post('/notifications/my/read-all');
  }

  // ── Parsers ──

  static bool _sameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;

  static DateTime? _parseDate(dynamic v) => v is String && v.isNotEmpty ? DateTime.tryParse(v) : null;

  static InvoiceStatus _parseInvoiceStatus(String? s) => switch (s?.toUpperCase()) {
        'PAID' => InvoiceStatus.paid,
        'OVERDUE' => InvoiceStatus.overdue,
        'CANCELLED' => InvoiceStatus.cancelled,
        _ => InvoiceStatus.unpaid,
      };

  static RequestStatus _parseRequestStatus(String? s) => switch (s?.toUpperCase()) {
        'ASSIGNED' => RequestStatus.assigned,
        'IN_PROGRESS' => RequestStatus.inProgress,
        'DONE' => RequestStatus.done,
        'CANCELLED' => RequestStatus.cancelled,
        _ => RequestStatus.newly,
      };

  static RequestCategory _parseCategory(String? s) => switch (s?.toLowerCase()) {
        'điện' => RequestCategory.electric,
        'nước' => RequestCategory.water,
        'thang máy' => RequestCategory.elevator,
        'vệ sinh' => RequestCategory.hygiene,
        'an ninh' => RequestCategory.security,
        _ => RequestCategory.other,
      };

  static VehicleType _parseVehicleType(String? s) => switch (s?.toUpperCase()) {
        'CAR' => VehicleType.car,
        'BICYCLE' => VehicleType.bicycle,
        'ELECTRIC_BIKE' => VehicleType.electricBike,
        _ => VehicleType.motorbike,
      };

  static VehicleStatus _parseVehicleStatus(String? s) => switch (s?.toUpperCase()) {
        'APPROVED' => VehicleStatus.approved,
        'REJECTED' => VehicleStatus.rejected,
        _ => VehicleStatus.pending,
      };

  static GuestStatus _parseGuestStatus(String? s) => switch (s?.toUpperCase()) {
        'CHECKED_IN' => GuestStatus.checkedIn,
        'CHECKED_OUT' => GuestStatus.checkedOut,
        'CANCELLED' => GuestStatus.cancelled,
        _ => GuestStatus.registered,
      };

  static DeclarationStatus _parseDeclStatus(String? s) => switch (s?.toUpperCase()) {
        'APPROVED' => DeclarationStatus.approved,
        'REJECTED' => DeclarationStatus.rejected,
        _ => DeclarationStatus.submitted,
      };

  static Relation _parseRelation(String? s, bool head) {
    if (head) return Relation.owner;
    final r = (s ?? '').toLowerCase();
    if (r.contains('chủ')) return Relation.owner;
    if (r.contains('vợ') || r.contains('chồng')) return Relation.spouse;
    if (r.contains('con')) return Relation.child;
    if (r.contains('bố') || r.contains('mẹ')) return Relation.parent;
    if (r.contains('anh') || r.contains('chị') || r.contains('em')) return Relation.sibling;
    return Relation.other;
  }

  static NotificationKind _parseNotifKind(String? raw) => switch (raw?.toUpperCase()) {
        'INVOICE' || 'PAYMENT' => NotificationKind.invoice,
        'REQUEST' => NotificationKind.request,
        'VEHICLE' => NotificationKind.vehicle,
        'DECLARATION' => NotificationKind.declaration,
        'SURVEY' => NotificationKind.survey,
        'ELECTION' => NotificationKind.election,
        _ => NotificationKind.guest,
      };
}
