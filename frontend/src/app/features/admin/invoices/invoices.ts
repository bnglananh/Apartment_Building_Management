import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { AppStore } from '../../../core/api/app-store';
import { INVOICE_STATUS, Invoice, InvoiceStatus } from '../../../core/api/models';
import { Fmt, sameDay } from '../../../core/format';
import { EmptyState } from '../../../shared/components/empty-state';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe, NumPipe, VndPipe } from '../../../shared/pipes/format.pipes';

type Tab = 'all' | InvoiceStatus;

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'unpaid', label: 'Chưa thanh toán' },
  { key: 'overdue', label: 'Quá hạn' },
  { key: 'paid', label: 'Đã thanh toán' },
];

@Component({
  selector: 'kv-invoices',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzInputModule,
    NzModalModule,
    NzRadioModule,
    NzSelectModule,
    NzTableModule,
    NzTooltipModule,
    PageHeader,
    StatusTag,
    EmptyState,
    Icon,
    VndPipe,
    NumPipe,
    KvDatePipe,
  ],
  templateUrl: './invoices.html',
  styleUrl: './invoices.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Invoices {
  protected readonly store = inject(AppStore);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  /** Query param `?status=overdue` (từ Tổng quan). */
  readonly status = input<string>();

  protected readonly STATUS = INVOICE_STATUS;
  protected readonly TABS = TABS;
  protected readonly fmt = Fmt;

  protected readonly periods = computed(() =>
    [...new Set(this.store.invoices().map((i) => +i.period))]
      .sort((a, b) => b - a)
      .map((t) => new Date(t)),
  );

  protected readonly tab = linkedSignal<Tab>(() => (TABS.some((t) => t.key === this.status()) ? (this.status() as Tab) : 'all'));
  /** Quá hạn thường nằm ở kỳ trước, nên mở từ link "quá hạn" thì xem mọi kỳ. */
  protected readonly period = linkedSignal<number | 'all'>(() => (this.status() === 'overdue' ? 'all' : +this.store.currentPeriod));
  protected readonly building = signal<'all' | string>('all');
  protected readonly search = signal('');
  protected readonly checked = signal<ReadonlySet<string>>(new Set());
  protected readonly selectedCode = signal<string | null>(null);
  protected readonly selected = computed(() => this.store.invoices().find((i) => i.code === this.selectedCode()) ?? null);

  /** Hóa đơn theo kỳ + tòa + tìm kiếm (chưa lọc trạng thái — dùng để đếm từng tab). */
  private readonly scoped = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.store
      .invoices()
      .filter(
        (i) =>
          (this.period() === 'all' || +i.period === this.period()) &&
          (this.building() === 'all' || i.apartment.startsWith(this.building() + '-')) &&
          (!q || i.code.toLowerCase().includes(q) || i.apartment.toLowerCase().includes(q) || i.owner.toLowerCase().includes(q)),
      );
  });

  protected readonly rows = computed(() => {
    const t = this.tab();
    const order: Record<InvoiceStatus, number> = { overdue: 0, unpaid: 1, paid: 2, cancelled: 3 };
    return this.scoped()
      .filter((i) => t === 'all' || i.status === t)
      .sort((a, b) => order[a.status] - order[b.status] || +b.period - +a.period || a.apartment.localeCompare(b.apartment));
  });

  protected readonly counts = computed(() => {
    const c: Record<Tab, number> = { all: 0, unpaid: 0, overdue: 0, paid: 0, cancelled: 0 };
    for (const i of this.scoped()) {
      c.all++;
      c[i.status]++;
    }
    return c;
  });

  protected readonly summary = computed(() => {
    const list = this.scoped().filter((i) => i.status !== 'cancelled');
    const billed = list.reduce((s, i) => s + i.total, 0);
    const collected = list.filter((i) => i.status === 'paid').reduce((s, i) => s + i.total, 0);
    const overdue = list.filter((i) => i.status === 'overdue').reduce((s, i) => s + i.total, 0);
    return { billed, collected, outstanding: billed - collected, overdue, rate: billed ? (collected / billed) * 100 : 0 };
  });

  protected readonly payable = computed(() => this.rows().filter((i) => i.status === 'unpaid' || i.status === 'overdue'));
  protected readonly allChecked = computed(() => this.payable().length > 0 && this.payable().every((i) => this.checked().has(i.code)));
  protected readonly someChecked = computed(() => !this.allChecked() && this.payable().some((i) => this.checked().has(i.code)));

  protected toggle(code: string, on: boolean) {
    this.checked.update((s) => {
      const n = new Set(s);
      if (on) n.add(code);
      else n.delete(code);
      return n;
    });
  }

  protected toggleAll(on: boolean) {
    this.checked.set(on ? new Set(this.payable().map((i) => i.code)) : new Set());
  }

  protected periodLabel(d: Date) {
    return sameDay(d, this.store.currentPeriod) ? `${Fmt.period(d)} · hiện tại` : Fmt.period(d);
  }

  protected daysLate(i: Invoice) {
    return Math.max(0, Math.floor((Date.now() - +i.dueDate) / 86_400_000));
  }

  protected remind(codes: string[]) {
    this.message.success(`Đã gửi nhắc thanh toán đến ${codes.length} căn hộ qua ứng dụng.`);
    this.checked.set(new Set());
  }

  protected markPaid(i: Invoice) {
    const ref: NzModalRef = this.modal.create({
      nzTitle: `Ghi nhận thanh toán ${i.code}`,
      nzContent: `Căn ${i.apartment} · ${Fmt.vnd(i.total)}. Chọn hình thức thu tiền để xác nhận đã thanh toán:`,
      nzFooter: [
        {
          label: 'Đóng',
          onClick: (): void => {
            ref.destroy();
          },
        },
        {
          label: 'Đã nhận VietQR',
          onClick: (): void => {
            this.store.setInvoiceStatus(i.code, 'paid', 'VIETQR');
            this.toggle(i.code, false);
            this.message.success(`Đã ghi nhận chuyển khoản VietQR hóa đơn ${i.code}.`);
            ref.destroy();
          },
        },
        {
          label: 'Thu tiền mặt',
          type: 'primary',
          onClick: (): void => {
            this.store.setInvoiceStatus(i.code, 'paid', 'CASH');
            this.toggle(i.code, false);
            this.message.success(`Đã ghi nhận thu tiền mặt hóa đơn ${i.code}.`);
            ref.destroy();
          },
        },
      ],
    });
  }

  protected reset() {
    this.tab.set('all');
    this.period.set(+this.store.currentPeriod);
    this.building.set('all');
    this.search.set('');
  }
}
