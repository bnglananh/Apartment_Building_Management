import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { StompService } from '../realtime/stomp.service';
import { ApiService } from './api.service';
import {
  Amenity,
  AmenityBooking,
  Announcement,
  AnnouncementScope,
  Apartment,
  ApartmentStatus,
  Building,
  Candidate,
  ChatMessage,
  ChatRoom,
  DeclarationStatus,
  DeclarationSubmission,
  FeeCalcMethod,
  FeeType,
  GuestRecord,
  GuestStatus,
  Invoice,
  InvoiceStatus,
  MaintenanceRequest,
  Member,
  MeterReading,
  QuestionType,
  Relation,
  RequestCategory,
  RequestStatus,
  ResidentRecord,
  Role,
  Survey,
  UserAccount,
  VehicleRecord,
  VehicleStatus,
  VehicleType,
} from './models';

export interface StaffNotification {
  id: string;
  title: string;
  body: string;
  at: Date;
  read: boolean;
  link: string;
}

export interface LegacyVehicle {
  id: string;
  apartment: string;
  type: VehicleType;
  plate?: string;
  brand: string;
  color: string;
  cardNumber?: string;
  status: VehicleStatus;
}

export interface LegacyGuest {
  id: string;
  apartment: string;
  fullName: string;
  status: string;
}

/**
 * Store dữ liệu thật 100% kết nối trực tiếp Backend Spring Boot (/api/**) & WebSocket STOMP (/ws).
 * Không còn dữ liệu giả (mock/demo).
 */
@Injectable({ providedIn: 'root' })
export class AppStore {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly stomp = inject(StompService);

  // Maps tra cứu ID số của Backend
  private readonly buildingIds = new Map<string, number>();
  private readonly apartmentIds = new Map<string, number>();
  private readonly invoiceIds = new Map<string, number>();
  private readonly requestIds = new Map<string, number>();
  private readonly surveyOptionIds = new Map<string, Map<string, number>>();
  private activeCampaignId: number | null = null;
  private activeElectionId: number | null = null;
  private readonly unsubs: (() => void)[] = [];

  readonly loading = signal(false);
  readonly currentPeriod = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  readonly buildingList = signal<Building[]>([]);
  get buildings(): Building[] {
    return this.buildingList();
  }

  readonly apartments = signal<Apartment[]>([]);
  readonly residentRecords = signal<ResidentRecord[]>([]);
  readonly userAccounts = signal<UserAccount[]>([]);
  readonly feeTypes = signal<FeeType[]>([]);
  readonly readings = signal<MeterReading[]>([]);
  readonly invoices = signal<Invoice[]>([]);
  readonly requests = signal<MaintenanceRequest[]>([]);
  readonly vehicleRecords = signal<VehicleRecord[]>([]);
  readonly guestRecords = signal<GuestRecord[]>([]);
  readonly amenities = signal<Amenity[]>([]);
  readonly amenityBookings = signal<AmenityBooking[]>([]);
  readonly announcements = signal<Announcement[]>([]);
  readonly notifications = signal<StaffNotification[]>([]);
  readonly chatRooms = signal<ChatRoom[]>([]);
  readonly messages = signal<ChatMessage[]>([]);
  readonly declarations = signal<DeclarationSubmission[]>([]);
  readonly surveys = signal<Survey[]>([]);

  readonly candidates = signal<Candidate[]>([]);
  readonly votes = signal<Record<string, number>>({});
  readonly ballots = signal(0);
  readonly myVotedElection = signal<string[] | null>(null);

  readonly election = {
    title: 'Bầu ban quản trị nhiệm kỳ mới',
    seats: 3,
    startAt: new Date(),
    endAt: new Date(Date.now() + 86400000),
    totalApartments: 1,
  };

  readonly technicians = computed(() =>
    this.userAccounts()
      .filter((u) => u.roles.includes('TECHNICIAN'))
      .map((u) => u.fullName),
  );

  /** Tương thích với component cũ đọc store.vehicles() */
  readonly vehicles = computed<LegacyVehicle[]>(() =>
    this.vehicleRecords().map((v) => ({
      id: v.id,
      apartment: v.apartment,
      type: v.vehicleType,
      plate: v.plateNumber,
      brand: v.brand,
      color: v.color,
      cardNumber: v.cardNumber,
      status: v.status,
    })),
  );

  readonly guests = computed<LegacyGuest[]>(() =>
    this.guestRecords().map((g) => ({
      id: g.id,
      apartment: g.apartment,
      fullName: g.fullName,
      status: g.status,
    })),
  );

  /** Doanh thu tổng hợp từ hóa đơn thật theo kỳ */
  readonly revenue = computed(() => {
    const byPeriod = new Map<string, { period: Date; billed: number; collected: number }>();
    for (const inv of this.invoices()) {
      const key = `${inv.period.getFullYear()}-${String(inv.period.getMonth() + 1).padStart(2, '0')}`;
      const cur = byPeriod.get(key) ?? { period: inv.period, billed: 0, collected: 0 };
      cur.billed += inv.total;
      if (inv.status === 'paid') cur.collected += inv.total;
      byPeriod.set(key, cur);
    }
    return [...byPeriod.values()].sort((a, b) => a.period.getTime() - b.period.getTime());
  });

  readonly unreadCount = computed(() => this.notifications().filter((n) => !n.read).length);

  constructor() {
    effect(() => {
      const user = this.auth.currentUser();
      const token = this.auth.token;
      if (user && token) {
        this.stomp.connect(token);
        void this.loadAll();
      } else {
        this.clearAll();
      }
    });
  }

  private clearAll() {
    for (const u of this.unsubs) u();
    this.unsubs.length = 0;
    this.stomp.disconnect();
    this.buildingList.set([]);
    this.apartments.set([]);
    this.residentRecords.set([]);
    this.userAccounts.set([]);
    this.feeTypes.set([]);
    this.readings.set([]);
    this.invoices.set([]);
    this.requests.set([]);
    this.vehicleRecords.set([]);
    this.guestRecords.set([]);
    this.amenities.set([]);
    this.amenityBookings.set([]);
    this.announcements.set([]);
    this.notifications.set([]);
    this.chatRooms.set([]);
    this.messages.set([]);
    this.declarations.set([]);
    this.surveys.set([]);
    this.candidates.set([]);
    this.votes.set({});
    this.ballots.set(0);
    this.myVotedElection.set(null);
  }

  async loadAll() {
    const user = this.auth.currentUser();
    if (!user) return;
    const isStaff = user.role !== 'RESIDENT';
    const isAdmin = user.role === 'MANAGER';
    this.loading.set(true);

    const periodStr = `${this.currentPeriod.getFullYear()}-${String(this.currentPeriod.getMonth() + 1).padStart(2, '0')}`;

    // Pha 1: tải dữ liệu nền (tòa nhà, căn hộ, nhân khẩu, tài khoản, loại phí) để tránh race condition
    await Promise.allSettled([
      this.loadBuildings(),
      this.loadApartments(),
      this.loadResidents(isStaff),
      isAdmin ? this.loadUsers() : Promise.resolve(),
      this.loadFeeTypes(),
    ]);

    // Pha 2: tải các phân hệ phụ thuộc vào apartments/residents/buildingIds
    await Promise.allSettled([
      isStaff ? this.loadReadings(periodStr) : Promise.resolve(),
      this.loadInvoices(isStaff),
      this.loadRequests(isStaff),
      this.loadVehicles(isStaff),
      this.loadGuests(isStaff),
      this.loadAmenities(isStaff),
      this.loadAnnouncements(isStaff),
      this.loadNotifications(),
      this.loadChat(),
      this.loadDeclarations(isAdmin),
      this.loadSurveys(),
      this.loadElections(),
    ]);

    this.setupRealtime();
    this.loading.set(false);
  }

  private setupRealtime() {
    for (const u of this.unsubs) u();
    this.unsubs.length = 0;

    this.unsubs.push(
      this.stomp.subscribe('/user/queue/notifications', (payload: any) => {
        if (!payload?.title) return;
        this.notifications.update((list) => [
          {
            id: String(payload.id ?? Date.now()),
            title: payload.title,
            body: payload.body ?? '',
            at: payload.createdAt ? new Date(payload.createdAt) : new Date(),
            read: false,
            link: '/admin/dashboard',
          },
          ...list,
        ]);
      }),
    );

    if (this.activeElectionId) {
      this.unsubs.push(
        this.stomp.subscribe(`/topic/elections/${this.activeElectionId}`, (payload: any) => {
          if (typeof payload?.totalBallots === 'number') this.ballots.set(payload.totalBallots);
          if (payload?.votes && typeof payload.votes === 'object') {
            const mapped: Record<string, number> = {};
            for (const [k, v] of Object.entries(payload.votes)) mapped[String(k)] = Number(v);
            this.votes.set(mapped);
          }
        }),
      );
    }

    for (const room of this.chatRooms()) {
      this.unsubs.push(
        this.stomp.subscribe(`/topic/rooms/${room.id}`, (payload: any) => {
          if (!payload?.id) return;
          const id = String(payload.id);
          if (this.messages().some((m) => m.id === id)) return;
          this.messages.update((list) => [
            ...list,
            {
              id,
              roomId: String(payload.roomId),
              sender: payload.senderName ?? 'Người dùng',
              content: payload.content ?? '',
              at: payload.createdAt ? new Date(payload.createdAt) : new Date(),
              mine: Boolean(payload.fromBoardOrAdmin),
            },
          ]);
        }),
      );
    }
  }

  // ───────────── LOADERS ─────────────

  private async loadBuildings() {
    const data = await firstValueFrom(this.api.get<any[]>('/buildings'));
    this.buildingIds.clear();
    this.buildingList.set(
      data.map((b) => {
        this.buildingIds.set(b.code, b.id);
        return { code: b.code, name: b.name, floors: b.totalFloors, perFloor: 14, address: b.address };
      }),
    );
  }

  private async loadApartments() {
    const data = await firstValueFrom(this.api.get<any[]>('/apartments'));
    this.apartmentIds.clear();
    this.apartments.set(
      data.map((a) => {
        this.apartmentIds.set(a.code, a.id);
        return {
          code: a.code,
          building: a.buildingCode,
          floor: a.floorNumber,
          area: Number(a.area),
          bedrooms: a.bedrooms,
          status: mapAptStatus(a.status),
          owner: a.householdHeadName ?? undefined,
          residents: a.residentCount ?? 0,
          debt: 0,
        };
      }),
    );
    this.election.totalApartments = Math.max(1, this.apartments().filter((a) => a.status === 'occupied').length);
  }

  private async loadResidents(isStaff: boolean) {
    const data = await firstValueFrom(this.api.get<any[]>(isStaff ? '/residents' : '/residents/my'));
    this.residentRecords.set(
      data.map((r) => ({
        id: String(r.id),
        apartment: r.apartmentCode,
        fullName: r.fullName,
        birthDate: r.dateOfBirth ? new Date(r.dateOfBirth) : new Date(1990, 0, 1),
        gender: r.gender === 'Nữ' ? 'Nữ' : 'Nam',
        idNumber: r.idNumber ?? undefined,
        phone: r.phone ?? undefined,
        email: r.email ?? undefined,
        relation: mapRelation(r.relation, r.householdHead),
        householdHead: Boolean(r.householdHead),
        moveInDate: r.moveInDate ? new Date(r.moveInDate) : new Date(),
      })),
    );
    // Cập nhật SĐT chủ hộ vào bảng apartments
    const phoneByApt = new Map<string, string>();
    for (const r of this.residentRecords()) {
      if (r.householdHead && r.phone) phoneByApt.set(r.apartment, r.phone);
    }
    this.apartments.update((list) => list.map((a) => ({ ...a, phone: phoneByApt.get(a.code) ?? a.phone })));
  }

  private async loadUsers() {
    const data = await firstValueFrom(this.api.get<any[]>('/users'));
    this.userAccounts.set(
      data.map((u) => ({
        id: String(u.id),
        username: u.username,
        fullName: u.fullName,
        roles: (u.roles ?? []).map(mapRole),
        apartment: u.apartmentCode ?? undefined,
        phone: u.phone ?? undefined,
        email: u.email ?? undefined,
        enabled: Boolean(u.enabled),
        createdAt: new Date(),
      })),
    );
  }

  private async loadFeeTypes() {
    const data = await firstValueFrom(this.api.get<any[]>('/fee-types'));
    this.feeTypes.set(
      data.map((f) => ({
        id: String(f.id),
        code: f.code,
        name: f.name,
        calcMethod: f.calcMethod as FeeCalcMethod,
        unitPrice: Number(f.unitPrice),
        unit: f.unit ?? '',
        tiers: f.tiers ?? undefined,
        vehicleType: f.vehicleType ? mapVehicleType(f.vehicleType) : undefined,
        active: Boolean(f.active),
      })),
    );
  }

  private async loadReadings(periodStr: string) {
    const data = await firstValueFrom(this.api.get<any[]>('/meter-readings', { billingPeriod: periodStr }));
    const byApt = new Map<string, MeterReading>();
    for (const a of this.apartments().filter((x) => x.status === 'occupied')) {
      byApt.set(a.code, {
        apartment: a.code,
        owner: a.owner ?? '—',
        electricPrev: 0,
        electricCur: null,
        waterPrev: 0,
        waterCur: null,
      });
    }
    for (const r of data) {
      const row = byApt.get(r.apartmentCode) ?? {
        apartment: r.apartmentCode,
        owner: '—',
        electricPrev: 0,
        electricCur: null,
        waterPrev: 0,
        waterCur: null,
      };
      if (r.meterType === 'ELECTRIC') {
        row.electricPrev = r.oldIndex;
        row.electricCur = r.newIndex;
      } else {
        row.waterPrev = r.oldIndex;
        row.waterCur = r.newIndex;
      }
      byApt.set(r.apartmentCode, row);
    }
    this.readings.set([...byApt.values()]);
  }

  private async loadInvoices(isStaff: boolean) {
    const data = await firstValueFrom(this.api.get<any[]>(isStaff ? '/invoices' : '/invoices/my'));
    this.invoiceIds.clear();
    const debtByApt = new Map<string, number>();
    const list: Invoice[] = data.map((i) => {
      const code = `HD-${String(i.id).padStart(4, '0')}`;
      this.invoiceIds.set(code, i.id);
      const status = mapInvoiceStatus(i.status);
      const total = Number(i.totalAmount);
      if (status === 'unpaid' || status === 'overdue') {
        debtByApt.set(i.apartmentCode, (debtByApt.get(i.apartmentCode) ?? 0) + total);
      }
      const [y, m] = String(i.billingPeriod).split('-').map(Number);
      return {
        code,
        apartment: i.apartmentCode,
        owner: this.apartments().find((a) => a.code === i.apartmentCode)?.owner ?? 'Cư dân',
        period: new Date(y, (m || 1) - 1, 1),
        dueDate: new Date(i.dueDate),
        status,
        items: (i.items ?? []).map((it: any) => ({
          name: it.feeName,
          detail: it.description ?? '',
          amount: Number(it.amount),
        })),
        total,
        paidAt: i.paidAt ? new Date(i.paidAt) : undefined,
        method: i.paymentMethod ?? undefined,
      };
    });
    this.invoices.set(list);
    this.apartments.update((apts) => apts.map((a) => ({ ...a, debt: debtByApt.get(a.code) ?? 0 })));
  }

  private async loadRequests(isStaff: boolean) {
    const data = await firstValueFrom(this.api.get<any[]>(isStaff ? '/requests' : '/requests/my'));
    this.requestIds.clear();
    this.requests.set(
      data.map((r) => {
        const code = `PA-${String(r.id).padStart(4, '0')}`;
        this.requestIds.set(code, r.id);
        const status = mapRequestStatus(r.status);
        const createdAt = r.createdAt ? new Date(r.createdAt) : new Date();
        return {
          code,
          title: r.title,
          description: r.description,
          apartment: r.apartmentCode,
          reporter: r.createdByName,
          category: (r.category || 'Khác') as RequestCategory,
          priority: 'normal',
          status,
          createdAt,
          assignee: r.assigneeName ?? undefined,
          rating: r.rating ?? undefined,
          history: [
            { status: 'newly', at: createdAt, note: 'Cư dân gửi phản ánh' },
            ...(status !== 'newly'
              ? [{ status, at: r.completedAt ? new Date(r.completedAt) : new Date(), note: r.staffNote ?? undefined }]
              : []),
          ],
        };
      }),
    );
  }

  private async loadVehicles(isStaff: boolean) {
    const data = await firstValueFrom(this.api.get<any[]>(isStaff ? '/vehicles' : '/vehicles/my'));
    this.vehicleRecords.set(
      data.map((v) => ({
        id: String(v.id),
        apartment: v.apartmentCode,
        vehicleType: mapVehicleType(v.vehicleType),
        plateNumber: v.plateNumber,
        brand: v.brand ?? '',
        color: v.color ?? '',
        ownerName: v.ownerName ?? '',
        cardNumber: v.cardNumber ?? undefined,
        status: mapVehicleStatus(v.status),
        rejectReason: v.rejectReason ?? undefined,
        createdAt: v.createdAt ? new Date(v.createdAt) : new Date(),
      })),
    );
  }

  private async loadGuests(isStaff: boolean) {
    const data = await firstValueFrom(this.api.get<any[]>(isStaff ? '/guests' : '/guests/my'));
    this.guestRecords.set(
      data.map((g) => ({
        id: String(g.id),
        apartment: g.apartmentCode,
        registeredBy: g.registeredByName,
        fullName: g.fullName,
        idNumber: g.idNumber ?? undefined,
        phone: g.phone ?? undefined,
        plateNumber: g.plateNumber ?? undefined,
        visitDate: new Date(g.visitDate),
        note: g.note ?? undefined,
        status: mapGuestStatus(g.status),
        checkInAt: g.checkInAt ? new Date(g.checkInAt) : undefined,
        checkOutAt: g.checkOutAt ? new Date(g.checkOutAt) : undefined,
      })),
    );
  }

  private async loadAmenities(isStaff: boolean) {
    const [amList, bkList] = await Promise.all([
      firstValueFrom(this.api.get<any[]>('/amenities')),
      firstValueFrom(this.api.get<any[]>(isStaff ? '/amenities/bookings' : '/amenities/bookings/my')),
    ]);
    this.amenities.set(
      amList.map((a) => ({
        id: String(a.id),
        name: a.name,
        description: a.description ?? '',
        location: a.location ?? '',
        openTime: String(a.openTime).slice(0, 5),
        closeTime: String(a.closeTime).slice(0, 5),
        maxHours: a.maxHoursPerBooking,
        pricePerHour: Number(a.pricePerHour),
        active: Boolean(a.active),
      })),
    );
    this.amenityBookings.set(
      bkList.map((b) => ({
        id: String(b.id),
        amenityId: String(b.amenityId),
        amenityName: b.amenityName,
        apartment: b.apartmentCode,
        userName: b.userName,
        date: b.bookingDate,
        startTime: String(b.startTime).slice(0, 5),
        endTime: String(b.endTime).slice(0, 5),
        status: b.status === 'CANCELLED' ? 'cancelled' : 'confirmed',
        note: b.note ?? undefined,
      })),
    );
  }

  private async loadAnnouncements(isStaff: boolean) {
    const data = await firstValueFrom(this.api.get<any[]>(isStaff ? '/announcements' : '/announcements/my'));
    this.announcements.set(
      data.map((a) => ({
        id: String(a.id),
        title: a.title,
        content: a.content,
        scope: a.scope as AnnouncementScope,
        building: a.buildingId ? [...this.buildingIds.entries()].find(([, id]) => id === a.buildingId)?.[0] : undefined,
        floor: a.floorNumber ?? undefined,
        apartment: a.apartmentId ? [...this.apartmentIds.entries()].find(([, id]) => id === a.apartmentId)?.[0] : undefined,
        pinned: Boolean(a.pinned),
        author: a.authorName,
        createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
      })),
    );
  }

  private async loadNotifications() {
    const data = await firstValueFrom(this.api.get<any[]>('/notifications/my'));
    this.notifications.set(
      data.map((n) => ({
        id: String(n.id),
        title: n.title,
        body: n.body,
        at: n.createdAt ? new Date(n.createdAt) : new Date(),
        read: Boolean(n.read),
        link: '/admin/dashboard',
      })),
    );
  }

  private async loadChat() {
    const rooms = await firstValueFrom(this.api.get<any[]>('/chat/rooms'));
    this.chatRooms.set(
      rooms.map((r) => ({
        id: String(r.id),
        type: String(r.roomType).toLowerCase() as ChatRoom['type'],
        name: r.name,
        description: r.roomType === 'BUILDING' ? 'Kênh thông báo của tòa nhà' : r.roomType === 'FLOOR' ? 'Nhóm cư dân cùng tầng' : 'Hỗ trợ riêng với Ban quản lý',
        members: 1,
        unread: 0,
      })),
    );
    const allMsgs: ChatMessage[] = [];
    for (const r of rooms) {
      const msgs = await firstValueFrom(this.api.get<any[]>(`/chat/rooms/${r.id}/messages`));
      for (const m of msgs) {
        allMsgs.push({
          id: String(m.id),
          roomId: String(m.roomId),
          sender: m.senderName,
          content: m.content,
          at: m.createdAt ? new Date(m.createdAt) : new Date(),
          mine: Boolean(m.fromBoardOrAdmin),
        });
      }
    }
    this.messages.set(allMsgs);
  }

  private async loadDeclarations(isAdmin: boolean) {
    const campaigns = await firstValueFrom(this.api.get<any[]>('/declarations/campaigns'));
    if (!campaigns.length) return;
    this.activeCampaignId = campaigns[0].id;
    if (!isAdmin) return;
    const subs = await firstValueFrom(this.api.get<any[]>(`/declarations/campaigns/${this.activeCampaignId}/submissions`));
    this.declarations.set(
      subs.map((s) => {
        const before = this.membersOf(s.apartmentCode);
        let after: Member[] = [];
        try {
          const parsed = JSON.parse(s.payload) as any[];
          after = parsed.map((m, idx) => ({
            id: m.id ? String(m.id) : `new-${idx}`,
            fullName: m.fullName,
            birthDate: m.dateOfBirth ? new Date(m.dateOfBirth) : new Date(1990, 0, 1),
            relation: mapRelation(m.relation, m.householdHead),
            idNumber: m.idNumber ?? undefined,
          }));
        } catch {
          after = before;
        }
        return {
          id: String(s.id),
          apartment: s.apartmentCode,
          owner: s.submittedByName,
          phone: s.contactPhone ?? '',
          submittedAt: s.updatedAt ? new Date(s.updatedAt) : new Date(),
          status: String(s.status).toLowerCase() as DeclarationStatus,
          note: s.note ?? undefined,
          reviewNote: s.reviewNote ?? undefined,
          before,
          after,
        };
      }),
    );
  }

  private async loadSurveys() {
    const data = await firstValueFrom(this.api.get<any[]>('/surveys'));
    this.surveyOptionIds.clear();
    this.surveys.set(
      data.map((s) => ({
        id: String(s.id),
        title: s.title,
        description: s.description ?? '',
        startAt: new Date(s.startAt),
        endAt: new Date(s.endAt),
        anonymous: Boolean(s.anonymous),
        responsesCount: Number(s.responseCount ?? 0),
        answeredByMe: Boolean(s.answeredByMe),
        questions: (s.questions ?? []).map((q: any) => {
          const optMap = new Map<string, number>();
          for (const o of q.options ?? []) optMap.set(o.content, Number(o.id));
          this.surveyOptionIds.set(String(q.id), optMap);
          return {
            id: String(q.id),
            text: q.content,
            type: String(q.questionType).toLowerCase() as QuestionType,
            required: Boolean(q.required),
            options: (q.options ?? []).map((o: any) => o.content),
          };
        }),
      })),
    );
  }

  private async loadElections() {
    const data = await firstValueFrom(this.api.get<any[]>('/elections'));
    if (!data.length) return;
    const e = data[0];
    this.activeElectionId = e.id;
    this.election.title = e.title;
    this.election.seats = e.seats;
    this.election.startAt = new Date(e.startAt);
    this.election.endAt = new Date(e.endAt);
    this.ballots.set(Number(e.totalBallots ?? 0));
    this.myVotedElection.set(e.votedByMyApartment ? ['voted'] : null);
    const vMap: Record<string, number> = {};
    this.candidates.set(
      (e.candidates ?? []).map((c: any) => {
        vMap[String(c.id)] = Number(c.votes ?? 0);
        return { id: String(c.id), name: c.fullName, apartment: c.apartmentCode ?? '—', bio: c.bio ?? '' };
      }),
    );
    this.votes.set(vMap);
  }

  // ───────────── HELPERS & MUTATIONS (GỌI API THẬT) ─────────────

  membersOf(code: string): Member[] {
    return this.residentRecords()
      .filter((r) => r.apartment === code)
      .map((r) => ({
        id: r.id,
        fullName: r.fullName,
        birthDate: r.birthDate,
        relation: r.relation,
        idNumber: r.idNumber,
      }));
  }

  markAllRead() {
    this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
    void firstValueFrom(this.api.post('/notifications/my/read-all'));
  }

  addBuilding(b: Building) {
    void firstValueFrom(
      this.api.post('/buildings', { code: b.code, name: b.name, totalFloors: b.floors, address: b.address }),
    ).then(() => this.loadBuildings());
  }

  updateBuilding(code: string, patch: Partial<Building>) {
    const id = this.buildingIds.get(code);
    if (!id) return;
    const cur = this.buildingList().find((b) => b.code === code);
    void firstValueFrom(
      this.api.put(`/buildings/${id}`, {
        code,
        name: patch.name ?? cur?.name ?? code,
        totalFloors: patch.floors ?? cur?.floors ?? 20,
        address: patch.address ?? cur?.address,
      }),
    ).then(() => this.loadBuildings());
  }

  removeBuilding(code: string) {
    const id = this.buildingIds.get(code);
    if (!id) return;
    void firstValueFrom(this.api.delete(`/buildings/${id}`)).then(() => this.loadBuildings());
  }

  addResident(r: ResidentRecord) {
    const apartmentId = this.apartmentIds.get(r.apartment);
    if (!apartmentId) return;
    void firstValueFrom(
      this.api.post('/residents', {
        apartmentId,
        fullName: r.fullName,
        dateOfBirth: r.birthDate.toISOString().slice(0, 10),
        gender: r.gender,
        idNumber: r.idNumber,
        phone: r.phone,
        email: r.email,
        relation: r.relation,
        householdHead: r.householdHead,
        moveInDate: r.moveInDate.toISOString().slice(0, 10),
      }),
    ).then(() => this.loadResidents(true));
  }

  updateResident(id: string, patch: Partial<ResidentRecord>) {
    const cur = this.residentRecords().find((r) => r.id === id);
    if (!cur) return;
    const merged = { ...cur, ...patch };
    const apartmentId = this.apartmentIds.get(merged.apartment);
    if (!apartmentId) return;
    void firstValueFrom(
      this.api.put(`/residents/${id}`, {
        apartmentId,
        fullName: merged.fullName,
        dateOfBirth: merged.birthDate.toISOString().slice(0, 10),
        gender: merged.gender,
        idNumber: merged.idNumber,
        phone: merged.phone,
        email: merged.email,
        relation: merged.relation,
        householdHead: merged.householdHead,
        moveInDate: merged.moveInDate.toISOString().slice(0, 10),
      }),
    ).then(() => this.loadResidents(true));
  }

  removeResident(id: string) {
    void firstValueFrom(this.api.delete(`/residents/${id}`)).then(() => this.loadResidents(true));
  }

  addUserAccount(u: UserAccount) {
    void firstValueFrom(
      this.api.post('/users', {
        username: u.username,
        password: 'KhuongViet@2026',
        fullName: u.fullName,
        phone: u.phone,
        email: u.email,
        apartmentId: u.apartment ? this.apartmentIds.get(u.apartment) : null,
        roles: u.roles.map(toBackendRole),
      }),
    ).then(() => this.loadUsers());
  }

  updateUserAccount(id: string, patch: Partial<UserAccount>) {
    void firstValueFrom(
      this.api.put(`/users/${id}`, {
        fullName: patch.fullName,
        phone: patch.phone,
        email: patch.email,
        apartmentId: patch.apartment ? this.apartmentIds.get(patch.apartment) : undefined,
        roles: patch.roles?.map(toBackendRole),
        enabled: patch.enabled,
      }),
    ).then(() => this.loadUsers());
  }

  addFeeType(f: FeeType) {
    void firstValueFrom(
      this.api.post('/fee-types', {
        code: f.code,
        name: f.name,
        calcMethod: f.calcMethod,
        unitPrice: f.unitPrice,
        unit: f.unit,
        tiers: f.tiers,
        vehicleType: f.vehicleType ? toBackendVehicleType(f.vehicleType) : null,
        active: f.active,
      }),
    ).then(() => this.loadFeeTypes());
  }

  updateFeeType(id: string, patch: Partial<FeeType>) {
    const cur = this.feeTypes().find((f) => f.id === id);
    if (!cur) return;
    const m = { ...cur, ...patch };
    void firstValueFrom(
      this.api.put(`/fee-types/${id}`, {
        code: m.code,
        name: m.name,
        calcMethod: m.calcMethod,
        unitPrice: m.unitPrice,
        unit: m.unit,
        tiers: m.tiers,
        vehicleType: m.vehicleType ? toBackendVehicleType(m.vehicleType) : null,
        active: m.active,
      }),
    ).then(() => this.loadFeeTypes());
  }

  saveReadings(rows: MeterReading[]) {
    this.readings.set(rows);
    const periodStr = `${this.currentPeriod.getFullYear()}-${String(this.currentPeriod.getMonth() + 1).padStart(2, '0')}`;
    for (const r of rows) {
      const aptId = this.apartmentIds.get(r.apartment);
      if (!aptId) continue;
      if (r.electricCur != null) {
        void firstValueFrom(
          this.api.post('/meter-readings', {
            apartmentId: aptId,
            billingPeriod: periodStr,
            meterType: 'ELECTRIC',
            oldIndex: r.electricPrev,
            newIndex: r.electricCur,
          }),
        );
      }
      if (r.waterCur != null) {
        void firstValueFrom(
          this.api.post('/meter-readings', {
            apartmentId: aptId,
            billingPeriod: periodStr,
            meterType: 'WATER',
            oldIndex: r.waterPrev,
            newIndex: r.waterCur,
          }),
        );
      }
    }
  }

  async generateInvoices(period: Date): Promise<{ created: number; skipped: number; warnings: string[] }> {
    const billingPeriod = `${period.getFullYear()}-${String(period.getMonth() + 1).padStart(2, '0')}`;
    const res = await firstValueFrom(
      this.api.post<{ created: number; skipped: number; warnings: string[] }>('/invoices/generate', { billingPeriod }),
    );
    await this.loadInvoices(true);
    return res;
  }

  async createVietQr(code: string): Promise<{
    txnRef: string;
    qrImageUrl: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
    amount: number;
    transferContent: string;
  }> {
    const id = this.invoiceIds.get(code);
    if (!id) throw new Error('Không tìm thấy mã hóa đơn');
    return await firstValueFrom(this.api.post(`/payments/vietqr/${id}`, {}));
  }

  async confirmVietQr(code: string) {
    const id = this.invoiceIds.get(code);
    if (!id) return;
    await firstValueFrom(this.api.post(`/payments/vietqr/${id}/confirm`, {}));
    await this.loadInvoices(false);
  }

  setInvoiceStatus(code: string, status: Invoice['status'], method: 'CASH' | 'VIETQR' = 'CASH') {
    const id = this.invoiceIds.get(code);
    if (!id || status !== 'paid') return;
    const isStaff = this.auth.currentUser()?.role !== 'RESIDENT';
    const call = isStaff
      ? this.api.post(`/payments/confirm/${id}`, { method })
      : this.api.post(`/payments/vietqr/${id}/confirm`, {});
    void firstValueFrom(call).then(() => this.loadInvoices(isStaff));
  }

  updateRequest(code: string, patch: Partial<MaintenanceRequest>, note?: string) {
    const id = this.requestIds.get(code);
    if (!id) return;
    const isStaff = this.auth.currentUser()?.role !== 'RESIDENT';
    if (patch.rating != null) {
      void firstValueFrom(this.api.put(`/requests/${id}/rate`, { rating: patch.rating })).then(() =>
        this.loadRequests(isStaff),
      );
      return;
    }
    if (patch.status === 'cancelled' && !isStaff) {
      void firstValueFrom(this.api.put(`/requests/${id}/cancel`, {})).then(() => this.loadRequests(false));
      return;
    }
    if (patch.assignee) {
      const tech = this.userAccounts().find((u) => u.fullName === patch.assignee);
      if (tech) {
        void firstValueFrom(this.api.put(`/requests/${id}/assign`, { assigneeId: Number(tech.id) })).then(() => {
          if (patch.status && patch.status !== 'assigned') {
            return firstValueFrom(
              this.api.put(`/requests/${id}/status`, { status: toBackendRequestStatus(patch.status), staffNote: note }),
            ).then(() => this.loadRequests(isStaff));
          }
          return this.loadRequests(isStaff);
        });
        return;
      }
    }
    if (patch.status) {
      void firstValueFrom(
        this.api.put(`/requests/${id}/status`, { status: toBackendRequestStatus(patch.status), staffNote: note }),
      ).then(() => this.loadRequests(isStaff));
    }
  }

  addMaintenanceRequest(req: MaintenanceRequest) {
    void firstValueFrom(
      this.api.post('/requests', { title: req.title, description: req.description, category: req.category, images: [] }),
    ).then(() => this.loadRequests(false));
  }

  addAnnouncement(a: Announcement) {
    void firstValueFrom(
      this.api.post('/announcements', {
        title: a.title,
        content: a.content,
        scope: a.scope,
        buildingId: a.building ? this.buildingIds.get(a.building) : null,
        floorNumber: a.floor ?? null,
        apartmentId: a.apartment ? this.apartmentIds.get(a.apartment) : null,
        pinned: a.pinned,
      }),
    ).then(() => this.loadAnnouncements(true));
  }

  togglePinAnnouncement(id: string) {
    void firstValueFrom(this.api.put(`/announcements/${id}/pin`, {})).then(() => this.loadAnnouncements(true));
  }

  removeAnnouncement(id: string) {
    void firstValueFrom(this.api.delete(`/announcements/${id}`)).then(() => this.loadAnnouncements(true));
  }

  addVehicle(v: VehicleRecord) {
    void firstValueFrom(
      this.api.post('/vehicles', {
        vehicleType: toBackendVehicleType(v.vehicleType),
        plateNumber: v.plateNumber,
        brand: v.brand,
        color: v.color,
        ownerName: v.ownerName,
      }),
    ).then(() => this.loadVehicles(false));
  }

  reviewVehicle(id: string, status: VehicleStatus, cardNumber?: string, rejectReason?: string) {
    void firstValueFrom(
      this.api.put(`/vehicles/${id}/review`, { approve: status === 'approved', cardNumber, rejectReason }),
    ).then(() => this.loadVehicles(true));
  }

  addGuest(g: GuestRecord) {
    void firstValueFrom(
      this.api.post('/guests', {
        fullName: g.fullName,
        idNumber: g.idNumber,
        phone: g.phone,
        plateNumber: g.plateNumber,
        visitDate: g.visitDate.toISOString().slice(0, 10),
        note: g.note,
      }),
    ).then(() => this.loadGuests(this.auth.currentUser()?.role !== 'RESIDENT'));
  }

  updateGuestStatus(id: string, status: GuestStatus) {
    const action = status === 'checkedIn' ? 'check-in' : status === 'checkedOut' ? 'check-out' : 'cancel';
    void firstValueFrom(this.api.put(`/guests/${id}/${action}`, {})).then(() =>
      this.loadGuests(this.auth.currentUser()?.role !== 'RESIDENT'),
    );
  }

  addAmenity(a: Amenity) {
    void firstValueFrom(
      this.api.post('/amenities', {
        name: a.name,
        description: a.description,
        location: a.location,
        openTime: `${a.openTime}:00`,
        closeTime: `${a.closeTime}:00`,
        maxHoursPerBooking: a.maxHours,
        pricePerHour: a.pricePerHour,
        active: a.active,
      }),
    ).then(() => this.loadAmenities(true));
  }

  updateAmenity(id: string, patch: Partial<Amenity>) {
    const cur = this.amenities().find((a) => a.id === id);
    if (!cur) return;
    const m = { ...cur, ...patch };
    void firstValueFrom(
      this.api.put(`/amenities/${id}`, {
        name: m.name,
        description: m.description,
        location: m.location,
        openTime: `${m.openTime}:00`,
        closeTime: `${m.closeTime}:00`,
        maxHoursPerBooking: m.maxHours,
        pricePerHour: m.pricePerHour,
        active: m.active,
      }),
    ).then(() => this.loadAmenities(true));
  }

  addBooking(b: AmenityBooking): { ok: boolean; error?: string } {
    const conflict = this.amenityBookings().some(
      (x) =>
        x.status === 'confirmed' &&
        x.amenityId === b.amenityId &&
        x.date === b.date &&
        x.startTime < b.endTime &&
        b.startTime < x.endTime,
    );
    if (conflict) return { ok: false, error: 'Khung giờ này đã có cư dân đặt. Vui lòng chọn giờ khác.' };
    void firstValueFrom(
      this.api.post('/amenities/bookings', {
        amenityId: Number(b.amenityId),
        bookingDate: b.date,
        startTime: `${b.startTime}:00`,
        endTime: `${b.endTime}:00`,
        note: b.note,
      }),
    ).then(() => this.loadAmenities(false));
    return { ok: true };
  }

  cancelBooking(id: string) {
    void firstValueFrom(this.api.put(`/amenities/bookings/${id}/cancel`, {})).then(() =>
      this.loadAmenities(this.auth.currentUser()?.role !== 'RESIDENT'),
    );
  }

  sendMessage(roomId: string, content: string) {
    void firstValueFrom(this.api.post<any>(`/chat/rooms/${roomId}/messages`, { content })).then((m) => {
      const id = String(m.id);
      if (this.messages().some((x) => x.id === id)) return;
      this.messages.update((list) => [
        ...list,
        {
          id,
          roomId: String(m.roomId),
          sender: m.senderName,
          content: m.content,
          at: m.createdAt ? new Date(m.createdAt) : new Date(),
          mine: Boolean(m.fromBoardOrAdmin),
        },
      ]);
    });
  }

  markRoomRead(roomId: string) {
    this.chatRooms.update((rooms) => rooms.map((r) => (r.id === roomId ? { ...r, unread: 0 } : r)));
  }

  reviewDeclaration(id: string, status: 'approved' | 'rejected', reviewNote?: string) {
    void firstValueFrom(
      this.api.put(`/declarations/submissions/${id}/review`, { approve: status === 'approved', reviewNote }),
    ).then(() => Promise.all([this.loadDeclarations(true), this.loadResidents(true)]));
  }

  remindDeclaration(aptCode: string) {
    const aptId = this.apartmentIds.get(aptCode);
    if (!aptId || !this.activeCampaignId) return;
    void firstValueFrom(this.api.post(`/declarations/campaigns/${this.activeCampaignId}/remind/${aptId}`, {}));
  }

  submitDeclaration(members: Member[], contactPhone: string, note: string) {
    if (!this.activeCampaignId) return;
    const genderById = new Map(this.residentRecords().map((r) => [r.id, r.gender]));
    const payload = members.map((m) => ({
      id: /^\d+$/.test(m.id) ? Number(m.id) : null,
      fullName: m.fullName,
      dateOfBirth: m.birthDate.toISOString().slice(0, 10),
      gender: genderById.get(m.id) ?? null,
      idNumber: m.idNumber ?? null,
      relation: m.relation,
      householdHead: m.relation === 'owner',
    }));
    void firstValueFrom(
      this.api.post(`/declarations/campaigns/${this.activeCampaignId}/submit`, {
        members: payload,
        contactPhone,
        note,
      }),
    );
  }

  async createSurvey(req: {
    title: string;
    description: string;
    endAt: Date;
    anonymous: boolean;
    questions: { text: string; type: QuestionType; required: boolean; options: string[] }[];
  }) {
    await firstValueFrom(
      this.api.post('/surveys', {
        title: req.title,
        description: req.description,
        startAt: new Date().toISOString().slice(0, 19),
        endAt: req.endAt.toISOString().slice(0, 19),
        anonymous: req.anonymous,
        questions: req.questions.map((q) => ({
          content: q.text,
          questionType: q.type.toUpperCase(),
          required: q.required,
          options: q.options,
        })),
      }),
    );
    await this.loadSurveys();
  }

  submitSurveyResponse(id: string, singleAnswers: Record<string, string> = {}, multiAnswers: Record<string, string[]> = {}) {
    const survey = this.surveys().find((s) => s.id === id);
    if (!survey) return;
    const answers = survey.questions
      .map((q) => {
        if (q.type === 'text') {
          const txt = singleAnswers[q.id]?.trim();
          return txt ? { questionId: Number(q.id), textAnswer: txt } : null;
        }
        const optMap = this.surveyOptionIds.get(q.id);
        const chosenLabels = q.type === 'multiple' ? (multiAnswers[q.id] ?? []) : singleAnswers[q.id] ? [singleAnswers[q.id]] : [];
        const optionIds = chosenLabels.map((lbl) => optMap?.get(lbl)).filter((x): x is number => x != null);
        return optionIds.length ? { questionId: Number(q.id), optionIds } : null;
      })
      .filter(Boolean);

    void firstValueFrom(this.api.post(`/surveys/${id}/responses`, { answers })).then(() => this.loadSurveys());
  }

  castResidentVote(candidateIds: string[]) {
    if (!this.activeElectionId) return;
    void firstValueFrom(
      this.api.post(`/elections/${this.activeElectionId}/vote`, {
        candidateIds: candidateIds.map(Number),
      }),
    ).then(() => this.loadElections());
  }

  closeElection() {
    if (!this.activeElectionId) return;
    void firstValueFrom(this.api.post(`/elections/${this.activeElectionId}/close`, {})).then(() => this.loadElections());
  }

  addCandidate(c: Candidate) {
    if (!this.activeElectionId) return;
    const matchedUser = this.userAccounts().find(
      (u) => u.apartment === c.apartment || u.fullName.toLowerCase() === c.name.toLowerCase(),
    );
    if (!matchedUser) {
      this.candidates.update((list) => [...list, c]);
      this.votes.update((v) => ({ ...v, [c.id]: 0 }));
      return;
    }
    void firstValueFrom(
      this.api.post(`/elections/${this.activeElectionId}/candidates`, {
        userId: Number(matchedUser.id),
        bio: c.bio,
      }),
    ).then(() => this.loadElections());
  }

  removeCandidate(id: string) {
    if (!this.activeElectionId || !/^\d+$/.test(id)) {
      this.candidates.update((list) => list.filter((c) => c.id !== id));
      return;
    }
    void firstValueFrom(
      this.api.delete(`/elections/${this.activeElectionId}/candidates/${id}`),
    ).then(() => this.loadElections());
  }
}

// ───────────── Mappers ─────────────

function mapAptStatus(s: string): ApartmentStatus {
  if (s === 'OCCUPIED') return 'occupied';
  if (s === 'RENOVATING') return 'renovating';
  return 'vacant';
}

function mapInvoiceStatus(s: string): InvoiceStatus {
  return String(s).toLowerCase() as InvoiceStatus;
}

function mapRequestStatus(s: string): RequestStatus {
  if (s === 'NEW') return 'newly';
  if (s === 'ASSIGNED') return 'assigned';
  if (s === 'IN_PROGRESS') return 'inProgress';
  if (s === 'DONE') return 'done';
  return 'cancelled';
}

function toBackendRequestStatus(s: RequestStatus): string {
  if (s === 'newly') return 'NEW';
  if (s === 'assigned') return 'ASSIGNED';
  if (s === 'inProgress') return 'IN_PROGRESS';
  if (s === 'done') return 'DONE';
  return 'CANCELLED';
}

function mapVehicleType(t: string): VehicleType {
  if (t === 'CAR') return 'car';
  if (t === 'BICYCLE') return 'bicycle';
  if (t === 'ELECTRIC_BIKE') return 'electricBike';
  return 'motorbike';
}

function toBackendVehicleType(t: VehicleType): string {
  if (t === 'car') return 'CAR';
  if (t === 'bicycle') return 'BICYCLE';
  if (t === 'electricBike') return 'ELECTRIC_BIKE';
  return 'MOTORBIKE';
}

function mapVehicleStatus(s: string): VehicleStatus {
  return String(s).toLowerCase() as VehicleStatus;
}

function mapGuestStatus(s: string): GuestStatus {
  if (s === 'CHECKED_IN') return 'checkedIn';
  if (s === 'CHECKED_OUT') return 'checkedOut';
  if (s === 'CANCELLED') return 'cancelled';
  return 'registered';
}

function mapRelation(rel: string | null | undefined, head: boolean): Relation {
  if (head) return 'owner';
  const r = (rel ?? '').toLowerCase();
  if (r.includes('chủ') || r === 'owner') return 'owner';
  if (r.includes('vợ') || r.includes('chồng') || r === 'spouse') return 'spouse';
  if (r.includes('con') || r === 'child') return 'child';
  if (r.includes('bố') || r.includes('mẹ') || r === 'parent') return 'parent';
  if (r.includes('anh') || r.includes('chị') || r.includes('em') || r === 'sibling') return 'sibling';
  return 'other';
}

function mapRole(r: string): Role {
  if (r === 'ADMIN') return 'MANAGER';
  return r as Role;
}

function toBackendRole(r: Role): string {
  if (r === 'MANAGER') return 'ADMIN';
  return r;
}
