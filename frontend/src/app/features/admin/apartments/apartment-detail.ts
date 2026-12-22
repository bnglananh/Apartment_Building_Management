import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { DemoStore } from '../../../core/api/demo-store';
import {
  Apartment,
  INVOICE_STATUS,
  RELATION_LABEL,
  REQUEST_STATUS,
  VEHICLE_STATUS,
  VEHICLE_TYPE,
} from '../../../core/api/models';
import { EmptyState } from '../../../shared/components/empty-state';
import { Icon } from '../../../shared/components/icon';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe, VndPipe } from '../../../shared/pipes/format.pipes';

/** Nội dung drawer chi tiết căn hộ: thông tin chung + tab Nhân khẩu / Hóa đơn / Xe / Phản ánh. */
@Component({
  selector: 'kv-apartment-detail',
  imports: [NzTabsModule, NzButtonModule, StatusTag, EmptyState, Icon, VndPipe, KvDatePipe],
  templateUrl: './apartment-detail.html',
  styleUrl: './apartment-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApartmentDetail {
  readonly apartment = input.required<Apartment>();

  private readonly store = inject(DemoStore);
  protected readonly RELATION = RELATION_LABEL;
  protected readonly INVOICE = INVOICE_STATUS;
  protected readonly REQUEST = REQUEST_STATUS;
  protected readonly VEHICLE = VEHICLE_STATUS;
  protected readonly VTYPE = VEHICLE_TYPE;
  protected readonly year = new Date().getFullYear();

  protected readonly members = computed(() => this.store.membersOf(this.apartment().code));
  protected readonly invoices = computed(() =>
    this.store
      .invoices()
      .filter((i) => i.apartment === this.apartment().code)
      .sort((a, b) => b.period.getTime() - a.period.getTime()),
  );
  protected readonly vehicles = computed(() => this.store.vehicles().filter((v) => v.apartment === this.apartment().code));
  protected readonly requests = computed(() => this.store.requests().filter((r) => r.apartment === this.apartment().code));

  protected readonly facts = computed(() => {
    const a = this.apartment();
    return [
      { label: 'Tòa · tầng', value: `Block ${a.building} · Tầng ${a.floor}` },
      { label: 'Diện tích', value: `${a.area.toLocaleString('vi-VN')} m²` },
      { label: 'Phòng ngủ', value: `${a.bedrooms}` },
      { label: 'Chủ hộ', value: a.owner ?? '—' },
      { label: 'Điện thoại', value: a.phone ?? '—' },
      { label: 'Công nợ', value: a.debt ? `${a.debt.toLocaleString('vi-VN')} ₫` : 'Không', debt: a.debt > 0 },
    ];
  });
}
