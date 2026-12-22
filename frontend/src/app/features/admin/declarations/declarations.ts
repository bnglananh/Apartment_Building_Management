import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { AppStore } from '../../../core/api/app-store';
import {
  Apartment,
  DECLARATION_STATUS,
  DeclarationStatus,
  DeclarationSubmission,
  Member,
  RELATION_LABEL,
  StatusMeta,
} from '../../../core/api/models';
import { Fmt } from '../../../core/format';
import { EmptyState } from '../../../shared/components/empty-state';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe } from '../../../shared/pipes/format.pipes';

type Field = 'fullName' | 'birthDate' | 'relation' | 'idNumber';
type Kind = 'same' | 'changed' | 'added' | 'removed';

interface DiffRow {
  id: string;
  kind: Kind;
  before?: Member;
  after?: Member;
  changed: ReadonlySet<Field>;
}

export type AptDeclarationState = DeclarationStatus | 'not_submitted';

interface ApartmentDeclarationRow {
  apartment: Apartment;
  submission: DeclarationSubmission | null;
  state: AptDeclarationState;
  currentMembers: Member[];
  added: number;
  removed: number;
  changed: number;
}

const FIELDS: { key: Field; label: string }[] = [
  { key: 'fullName', label: 'Họ tên' },
  { key: 'birthDate', label: 'Ngày sinh' },
  { key: 'relation', label: 'Quan hệ' },
  { key: 'idNumber', label: 'CCCD' },
];

const KIND_LABEL: Record<Kind, string> = {
  same: 'Không đổi',
  changed: 'Thay đổi',
  added: 'Thêm mới',
  removed: 'Rút khỏi hộ',
};

const APT_STATE_META: Record<AptDeclarationState, StatusMeta> = {
  ...DECLARATION_STATUS,
  not_submitted: { label: 'Chưa kê khai', tone: 'neutral' },
};

type Tab = 'all' | DeclarationStatus;
type ViewMode = 'table' | 'split';

/**
 * Kê khai nhân khẩu:
 * - Chế độ Danh sách căn hộ: bảng theo dõi tiến độ từng căn (Chờ duyệt / Đã duyệt / Cần bổ sung / Chưa kê khai),
 *   bấm vào từng căn hộ để mở màn hình chi tiết đối chiếu & duyệt.
 * - Chế độ Duyệt nhanh: chia 2 cột để BQL duyệt liên tiếp các hồ sơ đã nộp.
 */
@Component({
  selector: 'kv-declarations',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzInputModule,
    NzRadioModule,
    NzSelectModule,
    NzTableModule,
    PageHeader,
    StatusTag,
    EmptyState,
    Icon,
    KvDatePipe,
  ],
  templateUrl: './declarations.html',
  styleUrl: './declarations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Declarations {
  protected readonly store = inject(AppStore);
  private readonly message = inject(NzMessageService);

  protected readonly STATUS = DECLARATION_STATUS;
  protected readonly APT_STATE_META = APT_STATE_META;
  protected readonly FIELDS = FIELDS;
  protected readonly KIND_LABEL = KIND_LABEL;
  protected readonly RELATION_LABEL = RELATION_LABEL;
  protected readonly initials = Fmt.initials;
  protected readonly relative = Fmt.relative;

  // Chế độ hiển thị: mặc định bảng danh sách từng căn hộ
  protected readonly viewMode = signal<ViewMode>('table');

  // Bộ lọc cho chế độ bảng danh sách căn hộ
  protected readonly query = signal('');
  protected readonly buildingFilter = signal<string | null>(null);
  protected readonly stateFilter = signal<AptDeclarationState | 'all'>('all');

  // Drawer chi tiết căn hộ kê khai
  protected readonly detailAptCode = signal<string | null>(null);
  protected readonly detailShowSame = signal(true);
  protected readonly detailReviewNote = signal('');
  protected readonly remindedCodes = signal<ReadonlySet<string>>(new Set());

  // State cho chế độ duyệt nhanh (2 cột)
  protected readonly tab = signal<Tab>('submitted');
  protected readonly selectedId = signal<string | null>(null);
  protected readonly reviewNote = signal('');
  protected readonly showSame = signal(true);

  /** Hợp nhất tất cả căn hộ đang ở với bản kê khai tương ứng (nếu có). */
  protected readonly allApartmentRows = computed<ApartmentDeclarationRow[]>(() => {
    const subByApt = new Map(this.store.declarations().map((d) => [d.apartment, d]));
    const occupied = this.store.apartments().filter((a) => a.status === 'occupied');
    const order: Record<AptDeclarationState, number> = {
      submitted: 0,
      rejected: 1,
      approved: 2,
      not_submitted: 3,
    };

    return occupied
      .map((apartment) => {
        const submission = subByApt.get(apartment.code) ?? null;
        const state: AptDeclarationState = submission ? submission.status : 'not_submitted';
        const currentMembers = submission ? submission.before : this.store.membersOf(apartment.code);
        let added = 0;
        let removed = 0;
        let changed = 0;
        if (submission) {
          for (const r of diffMembers(submission.before, submission.after)) {
            if (r.kind === 'added') added++;
            else if (r.kind === 'removed') removed++;
            else if (r.kind === 'changed') changed++;
          }
        }
        return { apartment, submission, state, currentMembers, added, removed, changed };
      })
      .sort((a, b) => {
        const diffOrder = order[a.state] - order[b.state];
        if (diffOrder !== 0) return diffOrder;
        if (a.submission && b.submission) return +b.submission.submittedAt - +a.submission.submittedAt;
        return a.apartment.code.localeCompare(b.apartment.code);
      });
  });

  protected readonly summary = computed(() => {
    const rows = this.allApartmentRows();
    const total = rows.length;
    let submitted = 0;
    let approved = 0;
    let rejected = 0;
    let notSubmitted = 0;
    for (const r of rows) {
      if (r.state === 'submitted') submitted++;
      else if (r.state === 'approved') approved++;
      else if (r.state === 'rejected') rejected++;
      else notSubmitted++;
    }
    const done = submitted + approved + rejected;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, submitted, approved, rejected, notSubmitted, done, pct };
  });

  protected readonly filteredRows = computed(() => {
    const q = this.query().trim().toLowerCase();
    const bld = this.buildingFilter();
    const st = this.stateFilter();
    return this.allApartmentRows().filter((r) => {
      if (bld && r.apartment.building !== bld) return false;
      if (st !== 'all' && r.state !== st) return false;
      if (!q) return true;
      return (
        r.apartment.code.toLowerCase().includes(q) ||
        (r.apartment.owner?.toLowerCase().includes(q) ?? false) ||
        (r.apartment.phone?.toLowerCase().includes(q) ?? false) ||
        (r.submission?.owner.toLowerCase().includes(q) ?? false)
      );
    });
  });

  /** Dòng căn hộ đang mở trong drawer chi tiết. */
  protected readonly detailRow = computed<ApartmentDeclarationRow | null>(() => {
    const code = this.detailAptCode();
    if (!code) return null;
    return this.allApartmentRows().find((r) => r.apartment.code === code) ?? null;
  });

  protected readonly detailDiff = computed<DiffRow[]>(() => {
    const sub = this.detailRow()?.submission;
    return sub ? diffMembers(sub.before, sub.after) : [];
  });

  protected readonly visibleDetailDiff = computed(() =>
    this.detailShowSame() ? this.detailDiff() : this.detailDiff().filter((r) => r.kind !== 'same'),
  );

  protected readonly detailStats = computed(() => {
    const c = { added: 0, removed: 0, changed: 0, same: 0 };
    for (const r of this.detailDiff()) c[r.kind]++;
    return c;
  });

  // ── Chế độ duyệt nhanh (2 cột) ──

  protected readonly tabs = computed(() => {
    const list = this.store.declarations();
    const n = (s: DeclarationStatus) => list.filter((d) => d.status === s).length;
    return [
      { key: 'submitted' as Tab, label: 'Chờ duyệt', n: n('submitted') },
      { key: 'approved' as Tab, label: 'Đã duyệt', n: n('approved') },
      { key: 'rejected' as Tab, label: 'Cần bổ sung', n: n('rejected') },
      { key: 'all' as Tab, label: 'Tất cả', n: list.length },
    ];
  });

  protected readonly list = computed(() =>
    this.store
      .declarations()
      .filter((d) => this.tab() === 'all' || d.status === this.tab())
      .sort((a, b) => +b.submittedAt - +a.submittedAt),
  );

  protected readonly selected = computed<DeclarationSubmission | null>(() => {
    const list = this.list();
    return list.find((d) => d.id === this.selectedId()) ?? list[0] ?? null;
  });

  protected readonly diff = computed<DiffRow[]>(() => {
    const d = this.selected();
    return d ? diffMembers(d.before, d.after) : [];
  });

  protected readonly visibleDiff = computed(() =>
    this.showSame() ? this.diff() : this.diff().filter((r) => r.kind !== 'same'),
  );

  protected readonly stats = computed(() => {
    const c = { added: 0, removed: 0, changed: 0, same: 0 };
    for (const r of this.diff()) c[r.kind]++;
    return c;
  });

  protected openDetail(aptCode: string) {
    this.detailAptCode.set(aptCode);
    this.detailReviewNote.set('');
    this.detailShowSame.set(true);
  }

  protected closeDetail() {
    this.detailAptCode.set(null);
  }

  protected remindApartment(aptCode: string) {
    this.store.remindDeclaration(aptCode);
    this.remindedCodes.update((set) => new Set(set).add(aptCode));
    this.message.success(`Đã gửi thông báo nhắc kê khai nhân khẩu đến chủ hộ căn ${aptCode}.`);
  }

  protected select(d: DeclarationSubmission) {
    this.selectedId.set(d.id);
    this.reviewNote.set('');
  }

  protected value(m: Member | undefined, f: Field): string {
    if (!m) return '';
    switch (f) {
      case 'birthDate':
        return Fmt.date(m.birthDate);
      case 'relation':
        return RELATION_LABEL[m.relation];
      case 'idNumber':
        return m.idNumber ?? '—';
      default:
        return m.fullName;
    }
  }

  protected review(d: DeclarationSubmission, status: 'approved' | 'rejected', fromDrawer = false) {
    const note = (fromDrawer ? this.detailReviewNote() : this.reviewNote()).trim();
    if (status === 'rejected' && !note) {
      this.message.warning('Vui lòng ghi rõ nội dung cần cư dân bổ sung.');
      return;
    }
    this.store.reviewDeclaration(d.id, status, note || undefined);
    if (fromDrawer) {
      this.detailReviewNote.set('');
    } else {
      this.reviewNote.set('');
      this.selectedId.set(null);
    }
    this.message.success(
      status === 'approved'
        ? `Đã duyệt kê khai căn ${d.apartment}. Danh sách nhân khẩu đã được cập nhật.`
        : `Đã gửi yêu cầu bổ sung đến căn ${d.apartment}.`,
    );
  }
}

function diffMembers(before: Member[], after: Member[]): DiffRow[] {
  const rows: DiffRow[] = [];
  const afterById = new Map(after.map((m) => [m.id, m]));
  for (const b of before) {
    const a = afterById.get(b.id);
    if (!a) {
      rows.push({ id: b.id, kind: 'removed', before: b, changed: new Set() });
      continue;
    }
    const changed = new Set<Field>();
    if (a.fullName !== b.fullName) changed.add('fullName');
    if (+a.birthDate !== +b.birthDate) changed.add('birthDate');
    if (a.relation !== b.relation) changed.add('relation');
    if ((a.idNumber ?? '') !== (b.idNumber ?? '')) changed.add('idNumber');
    rows.push({ id: b.id, kind: changed.size ? 'changed' : 'same', before: b, after: a, changed });
  }
  const beforeIds = new Set(before.map((m) => m.id));
  for (const a of after) {
    if (!beforeIds.has(a.id)) rows.push({ id: a.id, kind: 'added', after: a, changed: new Set(FIELDS.map((f) => f.key)) });
  }
  return rows;
}
