import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';

import { AppStore } from '../../../core/api/app-store';
import { APARTMENT_STATUS, Apartment, ApartmentStatus } from '../../../core/api/models';
import { EmptyState } from '../../../shared/components/empty-state';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { NumPipe, VndPipe } from '../../../shared/pipes/format.pipes';
import { ApartmentDetail } from './apartment-detail';

type View = 'table' | 'plan';

/** Danh sách căn hộ: lọc theo tòa, tầng, trạng thái; chế độ bảng và sơ đồ tầng dạng lưới ô căn. */
@Component({
  selector: 'kv-apartments',
  imports: [
    FormsModule,
    NzTableModule,
    NzSelectModule,
    NzRadioModule,
    NzInputModule,
    NzButtonModule,
    NzDrawerModule,
    NzTooltipModule,
    PageHeader,
    StatusTag,
    EmptyState,
    Icon,
    VndPipe,
    NumPipe,
    ApartmentDetail,
  ],
  templateUrl: './apartments.html',
  styleUrl: './apartments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class Apartments {
  /** ?q=A-05.03 từ ô tìm kiếm trên header */
  readonly q = input<string>();

  protected readonly store = inject(AppStore);
  protected readonly STATUS = APARTMENT_STATUS;
  protected readonly statuses = Object.keys(APARTMENT_STATUS) as ApartmentStatus[];
  protected readonly floors = Array.from({ length: 16 }, (_, i) => i + 1);

  protected readonly view = signal<View>((localStorage.getItem('kv.apt.view') as View) ?? 'table');
  protected readonly building = signal<string>('all');
  protected readonly floor = signal<number | null>(null);
  protected readonly status = signal<ApartmentStatus | null>(null);
  protected readonly search = signal('');
  protected readonly debtOnly = signal(false);
  protected readonly selected = signal<Apartment | null>(null);

  constructor() {
    // Mở từ ô tìm kiếm: điền vào bộ lọc và mở luôn chi tiết nếu khớp đúng mã căn
    effect(() => {
      const q = this.q();
      if (!q) return;
      this.search.set(q);
      const exact = this.store.apartments().find((a) => a.code.toLowerCase() === q.toLowerCase());
      if (exact) this.selected.set(exact);
    });
  }

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.store.apartments().filter(
      (a) =>
        (this.building() === 'all' || a.building === this.building()) &&
        (this.floor() === null || a.floor === this.floor()) &&
        (this.status() === null || a.status === this.status()) &&
        (!this.debtOnly() || a.debt > 0) &&
        (!q || a.code.toLowerCase().includes(q) || a.owner?.toLowerCase().includes(q) || a.phone?.replace(/\s/g, '').includes(q.replace(/\s/g, ''))),
    );
  });

  protected readonly counts = computed(() => {
    const list = this.store.apartments();
    return {
      total: list.length,
      occupied: list.filter((a) => a.status === 'occupied').length,
      vacant: list.filter((a) => a.status === 'vacant').length,
      renovating: list.filter((a) => a.status === 'renovating').length,
      debt: list.filter((a) => a.debt > 0).length,
    };
  });

  /** Sơ đồ tầng: mỗi tòa một khối, tầng cao ở trên. Căn không khớp bộ lọc hiện mờ thay vì ẩn để giữ hình khối. */
  protected readonly plan = computed(() => {
    const match = new Set(this.filtered().map((a) => a.code));
    const maxFloors = this.store.buildings[0]?.floors ?? 16;
    return this.store.buildings
      .filter((b) => this.building() === 'all' || b.code === this.building())
      .map((b) => ({
        building: b,
        floors: Array.from({ length: maxFloors }, (_, i) => maxFloors - i).map((f) => ({
          floor: f,
          units: this.store
            .apartments()
            .filter((a) => a.building === b.code && a.floor === f)
            .map((a) => ({ a, dim: !match.has(a.code) })),
        })),
      }));
  });

  protected readonly hasFilter = computed(
    () => this.building() !== 'all' || this.floor() !== null || this.status() !== null || !!this.search() || this.debtOnly(),
  );

  protected setView(v: View) {
    this.view.set(v);
    localStorage.setItem('kv.apt.view', v);
  }

  protected reset() {
    this.building.set('all');
    this.floor.set(null);
    this.status.set(null);
    this.search.set('');
    this.debtOnly.set(false);
  }

  protected unitTip(a: Apartment) {
    const parts = [a.code, APARTMENT_STATUS[a.status].label];
    if (a.owner) parts.push(a.owner);
    if (a.debt) parts.push(`Nợ ${a.debt.toLocaleString('vi-VN')} ₫`);
    return parts.join(' · ');
  }
}
