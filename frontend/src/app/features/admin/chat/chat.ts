import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { AppStore } from '../../../core/api/app-store';
import { APARTMENT_STATUS, ChatMessage, ChatRoom, ChatRoomType, REQUEST_STATUS } from '../../../core/api/models';
import { Fmt, sameDay } from '../../../core/format';
import { Icon, IconName } from '../../../shared/components/icon';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe, VndPipe } from '../../../shared/pipes/format.pipes';

type Filter = 'all' | 'support' | 'group';

const GROUPS: { type: ChatRoomType; label: string }[] = [
  { type: 'support', label: 'Hỗ trợ cư dân' },
  { type: 'building', label: 'Kênh tòa nhà' },
  { type: 'floor', label: 'Nhóm tầng' },
];

const ROOM_ICON: Record<ChatRoomType, IconName> = { support: 'support', building: 'announcement', floor: 'residents' };

const QUICK_REPLIES = [
  'Dạ BQL đã ghi nhận ạ.',
  'Kỹ thuật viên sẽ liên hệ anh/chị trong 30 phút tới.',
  'Anh/chị vui lòng gửi thêm hình ảnh giúp BQL nhé.',
];

interface DayGroup {
  day: Date;
  label: string;
  items: (ChatMessage & { first: boolean })[];
}

/** Chat 3 cột: danh sách phòng · hội thoại · thông tin căn hộ / phòng. */
@Component({
  selector: 'kv-chat',
  imports: [RouterLink, NzButtonModule, NzInputModule, NzTooltipModule, Icon, StatusTag, KvDatePipe, VndPipe],
  templateUrl: './chat.html',
  styleUrl: './chat.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Chat {
  protected readonly store = inject(AppStore);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly composer = viewChild<ElementRef<HTMLTextAreaElement>>('composer');

  protected readonly GROUPS = GROUPS;
  protected readonly ROOM_ICON = ROOM_ICON;
  protected readonly QUICK = QUICK_REPLIES;
  protected readonly APT_STATUS = APARTMENT_STATUS;
  protected readonly REQ_STATUS = REQUEST_STATUS;
  protected readonly initials = Fmt.initials;

  protected readonly filter = signal<Filter>('all');
  protected readonly search = signal('');
  private readonly selectedRoomId = signal<string>('');
  protected readonly roomId = computed(() => this.selectedRoomId() || this.store.chatRooms()[0]?.id || '');
  protected readonly draft = signal('');

  protected readonly room = computed(() => {
    const id = this.roomId();
    return this.store.chatRooms().find((r) => r.id === id) ?? this.store.chatRooms()[0] ?? null;
  });

  private readonly lastByRoom = computed(() => {
    const map = new Map<string, ChatMessage>();
    for (const m of this.store.messages()) {
      const cur = map.get(m.roomId);
      if (!cur || +m.at > +cur.at) map.set(m.roomId, m);
    }
    return map;
  });

  protected readonly groups = computed(() => {
    const q = this.search().trim().toLowerCase();
    const f = this.filter();
    const rooms = this.store
      .chatRooms()
      .filter((r) => (f === 'all' || (f === 'support' ? r.type === 'support' : r.type !== 'support')) && (!q || `${r.name} ${r.apartment ?? ''}`.toLowerCase().includes(q)))
      .sort((a, b) => +(this.lastByRoom().get(b.id)?.at ?? 0) - +(this.lastByRoom().get(a.id)?.at ?? 0));
    return GROUPS.map((g) => ({ ...g, rooms: rooms.filter((r) => r.type === g.type) })).filter((g) => g.rooms.length);
  });

  protected readonly supportUnread = computed(() =>
    this.store
      .chatRooms()
      .filter((r) => r.type === 'support')
      .reduce((s, r) => s + r.unread, 0),
  );

  /** Tin nhắn phòng đang mở, gom theo ngày; `first` = tin đầu của một chuỗi cùng người gửi (hiện tên). */
  protected readonly days = computed<DayGroup[]>(() => {
    const list = this.store
      .messages()
      .filter((m) => m.roomId === this.roomId())
      .sort((a, b) => +a.at - +b.at);
    const out: DayGroup[] = [];
    let prev: ChatMessage | undefined;
    for (const m of list) {
      let g = out[out.length - 1];
      if (!g || !sameDay(g.day, m.at)) {
        g = { day: m.at, label: this.dayLabel(m.at), items: [] };
        out.push(g);
        prev = undefined;
      }
      const first = !prev || prev.sender !== m.sender || +m.at - +prev.at > 10 * 60_000;
      g.items.push({ ...m, first });
      prev = m;
    }
    return out;
  });

  /** Thông tin bên phải cho phòng hỗ trợ: căn hộ, phản ánh đang mở, hóa đơn kỳ này. */
  protected readonly context = computed(() => {
    const code = this.room()?.apartment;
    if (!code) return null;
    const apartment = this.store.apartments().find((a) => a.code === code);
    const requests = this.store.requests().filter((r) => r.apartment === code);
    const invoice = this.store
      .invoices()
      .filter((i) => i.apartment === code)
      .sort((a, b) => +b.period - +a.period)[0];
    return { apartment, requests, invoice };
  });

  protected readonly canSend = computed(() => this.draft().trim().length > 0);

  constructor() {
    const initial = this.roomId();
    if (initial) this.store.markRoomRead(initial);
    // Cuộn xuống cuối khi đổi phòng hoặc có tin mới.
    afterRenderEffect(() => {
      this.days();
      const el = untracked(() => this.scroller()?.nativeElement);
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  protected last(room: ChatRoom) {
    return this.lastByRoom().get(room.id);
  }

  protected select(room: ChatRoom) {
    this.selectedRoomId.set(room.id);
    this.draft.set('');
    if (room.unread) this.store.markRoomRead(room.id);
    queueMicrotask(() => this.composer()?.nativeElement.focus());
  }

  protected send() {
    const text = this.draft().trim();
    const id = this.roomId();
    if (!text || !id) return;
    this.store.sendMessage(id, text);
    this.draft.set('');
  }

  protected onKey(ev: KeyboardEvent) {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      this.send();
    }
  }

  protected quick(text: string) {
    this.draft.set(text);
    this.composer()?.nativeElement.focus();
  }

  protected shortTime(d: Date) {
    const now = new Date();
    if (sameDay(d, now)) return Fmt.time(d);
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return 'Hôm qua';
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  private dayLabel(d: Date) {
    const now = new Date();
    if (sameDay(d, now)) return 'Hôm nay';
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return 'Hôm qua';
    return Fmt.date(d);
  }
}
