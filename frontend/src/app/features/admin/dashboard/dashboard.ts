import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTableModule } from 'ng-zorro-antd/table';

import { AppStore } from '../../../core/api/app-store';
import { PRIORITY, REQUEST_STATUS } from '../../../core/api/models';
import { Fmt } from '../../../core/format';
import { BarChart } from '../../../shared/components/bar-chart';
import { Icon } from '../../../shared/components/icon';
import { KpiCard } from '../../../shared/components/kpi-card';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe, VndPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-dashboard',
  imports: [PageHeader, KpiCard, BarChart, StatusTag, Icon, VndPipe, KvDatePipe, NzButtonModule, NzTableModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Dashboard {
  private readonly store = inject(AppStore);
  protected readonly REQUEST_STATUS = REQUEST_STATUS;
  protected readonly PRIORITY = PRIORITY;

  protected readonly period = this.store.currentPeriod;
  protected readonly now = new Date();

  protected readonly chartLabels = computed(() => this.store.revenue().map((r) => Fmt.shortPeriod(r.period)));
  protected readonly chartSeries = computed(() => [
    { name: 'Phát hành', values: this.store.revenue().map((r) => r.billed) },
    { name: 'Đã thu', values: this.store.revenue().map((r) => r.collected) },
  ]);

  private readonly currentInvoices = computed(() =>
    this.store.invoices().filter((i) => i.period.getTime() === this.period.getTime()),
  );

  protected readonly billed = computed(() => this.currentInvoices().reduce((s, i) => s + i.total, 0));
  protected readonly collected = computed(() =>
    this.currentInvoices()
      .filter((i) => i.status === 'paid')
      .reduce((s, i) => s + i.total, 0),
  );
  protected readonly collectRate = computed(() => (this.billed() ? (this.collected() / this.billed()) * 100 : 0));

  protected readonly debt = computed(() => this.store.apartments().reduce((s, a) => s + a.debt, 0));
  protected readonly debtors = computed(() =>
    this.store
      .apartments()
      .filter((a) => a.debt > 0)
      .sort((a, b) => b.debt - a.debt),
  );

  protected readonly openRequests = computed(() =>
    this.store
      .requests()
      .filter((r) => r.status !== 'done' && r.status !== 'cancelled')
      .sort((a, b) => {
        const p = { high: 0, normal: 1, low: 2 };
        return p[a.priority] - p[b.priority] || a.createdAt.getTime() - b.createdAt.getTime();
      }),
  );

  protected readonly occupancy = computed(() => {
    const list = this.store.apartments();
    return list.length ? (list.filter((a) => a.status === 'occupied').length / list.length) * 100 : 0;
  });

  /** Phân bổ trạng thái hóa đơn kỳ này cho thanh xếp chồng. */
  protected readonly invoiceSplit = computed(() => {
    const list = this.currentInvoices();
    const count = (s: string) => list.filter((i) => i.status === s).length;
    const total = list.length || 1;
    return [
      { label: 'Đã thanh toán', n: count('paid'), tone: 'success', pct: (count('paid') / total) * 100 },
      { label: 'Chưa thanh toán', n: count('unpaid'), tone: 'warning', pct: (count('unpaid') / total) * 100 },
      { label: 'Quá hạn', n: count('overdue'), tone: 'error', pct: (count('overdue') / total) * 100 },
    ];
  });

  protected readonly byBuilding = computed(() =>
    this.store.buildings.map((b) => {
      const list = this.currentInvoices().filter((i) => i.apartment.startsWith(b.code));
      const paid = list.filter((i) => i.status === 'paid');
      return {
        name: b.name,
        rate: (paid.length / (list.length || 1)) * 100,
        paid: paid.length,
        total: list.length,
      };
    }),
  );

  protected readonly todos = computed(() => [
    {
      icon: 'declaration' as const,
      label: 'Kê khai chờ duyệt',
      n: this.store.declarations().filter((d) => d.status === 'submitted').length,
      link: '/admin/declarations',
    },
    {
      icon: 'vehicle' as const,
      label: 'Đăng ký xe chờ duyệt',
      n: this.store.vehicles().filter((v) => v.status === 'pending').length,
      link: '/admin/vehicles',
    },
    {
      icon: 'chat' as const,
      label: 'Tin nhắn hỗ trợ chưa đọc',
      n: this.store.chatRooms().reduce((s, r) => s + (r.type === 'support' ? r.unread : 0), 0),
      link: '/admin/chat',
    },
    {
      icon: 'meter' as const,
      label: 'Căn chưa nhập chỉ số',
      n: this.store.readings().filter((r) => r.electricCur === null).length,
      link: '/admin/meter-readings',
    },
  ]);

  protected readonly sparkRevenue = computed(() => this.store.revenue().slice(-11).map((r) => r.collected));
  protected readonly sparkDebt = [38, 41, 36, 44, 40, 37, 35, 39, 33, 31, 34].map((x) => x * 1e6);
  protected readonly sparkRequests = [14, 11, 16, 12, 9, 13, 10, 8, 12, 9, 9];
  protected readonly fmt = Fmt;
}
