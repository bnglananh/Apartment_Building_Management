import { CdkDrag, CdkDragDrop, CdkDragPlaceholder, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { DemoStore } from '../../../core/api/demo-store';
import {
  MaintenanceRequest,
  PRIORITY,
  Priority,
  REQUEST_CATEGORIES,
  REQUEST_STATUS,
  RequestCategory,
  RequestStatus,
} from '../../../core/api/models';
import { Fmt } from '../../../core/format';
import { EmptyState } from '../../../shared/components/empty-state';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe } from '../../../shared/pipes/format.pipes';

type View = 'kanban' | 'table';

/** Cột Kanban theo luồng xử lý; "Đã hủy" chỉ xem ở dạng bảng. */
const COLUMNS: RequestStatus[] = ['newly', 'assigned', 'inProgress', 'done'];

/** Bước tiếp theo của luồng xử lý. */
const NEXT: Partial<Record<RequestStatus, { to: RequestStatus; label: string }>> = {
  newly: { to: 'assigned', label: 'Giao kỹ thuật' },
  assigned: { to: 'inProgress', label: 'Bắt đầu xử lý' },
  inProgress: { to: 'done', label: 'Hoàn thành' },
};

const VIEW_KEY = 'kv.req.view';

@Component({
  selector: 'kv-requests',
  imports: [
    FormsModule,
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragPlaceholder,
    NzButtonModule,
    NzDrawerModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    NzTooltipModule,
    PageHeader,
    StatusTag,
    EmptyState,
    Icon,
    KvDatePipe,
  ],
  templateUrl: './requests.html',
  styleUrl: './requests.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Requests {
  protected readonly store = inject(DemoStore);
  private readonly message = inject(NzMessageService);

  protected readonly STATUS = REQUEST_STATUS;
  protected readonly PRIORITY = PRIORITY;
  protected readonly CATEGORIES = REQUEST_CATEGORIES;
  protected readonly COLUMNS = COLUMNS;
  protected readonly NEXT = NEXT;
  protected readonly priorities = Object.keys(PRIORITY) as Priority[];
  protected readonly statuses = Object.keys(REQUEST_STATUS) as RequestStatus[];
  protected readonly initials = Fmt.initials;

  protected readonly view = signal<View>((localStorage.getItem(VIEW_KEY) as View) ?? 'kanban');
  protected readonly search = signal('');
  protected readonly category = signal<RequestCategory | null>(null);
  protected readonly priority = signal<Priority | null>(null);
  protected readonly assignee = signal<string | null>(null);

  protected readonly selectedCode = signal<string | null>(null);
  protected readonly selected = computed(() => this.store.requests().find((r) => r.code === this.selectedCode()) ?? null);
  protected readonly note = signal('');
  protected readonly pickTech = signal<string | null>(null);

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const rank: Record<Priority, number> = { high: 0, normal: 1, low: 2 };
    return this.store
      .requests()
      .filter(
        (r) =>
          (!this.category() || r.category === this.category()) &&
          (!this.priority() || r.priority === this.priority()) &&
          (!this.assignee() || r.assignee === this.assignee()) &&
          (!q || [r.code, r.title, r.apartment, r.reporter].some((s) => s.toLowerCase().includes(q))),
      )
      .sort((a, b) => rank[a.priority] - rank[b.priority] || +b.createdAt - +a.createdAt);
  });

  protected readonly board = computed(() =>
    COLUMNS.map((status) => ({ status, items: this.filtered().filter((r) => r.status === status) })),
  );

  protected readonly openCount = computed(() => this.store.requests().filter((r) => r.status !== 'done' && r.status !== 'cancelled').length);
  protected readonly urgentCount = computed(
    () => this.store.requests().filter((r) => r.priority === 'high' && r.status !== 'done' && r.status !== 'cancelled').length,
  );
  protected readonly hasFilter = computed(() => !!(this.search() || this.category() || this.priority() || this.assignee()));

  protected setView(v: View) {
    this.view.set(v);
    localStorage.setItem(VIEW_KEY, v);
  }

  protected open(r: MaintenanceRequest) {
    this.selectedCode.set(r.code);
    this.pickTech.set(r.assignee ?? null);
    this.note.set('');
  }

  protected reset() {
    this.search.set('');
    this.category.set(null);
    this.priority.set(null);
    this.assignee.set(null);
  }

  /** Kéo thẻ sang cột khác = đổi trạng thái. Chưa có kỹ thuật viên thì mở chi tiết để giao trước. */
  protected drop(ev: CdkDragDrop<RequestStatus, RequestStatus, MaintenanceRequest>) {
    const to = ev.container.data;
    const r = ev.item.data;
    if (ev.previousContainer === ev.container || r.status === to) return;
    if (to !== 'newly' && !r.assignee) {
      this.open(r);
      this.message.warning(`Chọn kỹ thuật viên cho ${r.code} trước khi chuyển sang "${REQUEST_STATUS[to].label}".`);
      return;
    }
    this.store.updateRequest(r.code, { status: to, ...(to === 'newly' ? { assignee: undefined } : {}) }, 'Cập nhật trên bảng Kanban');
    this.message.success(`${r.code} → ${REQUEST_STATUS[to].label}`);
  }

  protected advance(r: MaintenanceRequest) {
    const next = NEXT[r.status];
    if (!next) return;
    const tech = this.pickTech();
    if (next.to === 'assigned' && !tech) {
      this.message.warning('Vui lòng chọn kỹ thuật viên.');
      return;
    }
    const note = this.note().trim() || (next.to === 'assigned' ? `Giao cho kỹ thuật viên ${tech}` : undefined);
    this.store.updateRequest(r.code, { status: next.to, ...(tech ? { assignee: tech } : {}) }, note);
    this.note.set('');
    this.message.success(`${r.code}: ${REQUEST_STATUS[next.to].label}`);
  }

  protected reassign(r: MaintenanceRequest, tech: string | null) {
    this.pickTech.set(tech);
    if (r.status === 'newly' || !tech || tech === r.assignee) return;
    this.store.updateRequest(r.code, { assignee: tech });
    this.message.success(`Đã chuyển ${r.code} cho ${tech}.`);
  }

  protected cancel(r: MaintenanceRequest) {
    this.store.updateRequest(r.code, { status: 'cancelled' }, this.note().trim() || 'Ban quản lý hủy phản ánh');
    this.note.set('');
    this.message.info(`Đã hủy ${r.code}.`);
  }

  protected age(r: MaintenanceRequest) {
    return Fmt.relative(r.createdAt);
  }
}
