import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { DemoStore } from '../../../core/api/demo-store';
import { GUEST_STATUS, GuestRecord, GuestStatus } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv, DateTimePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-guests',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzTableModule,
    Icon,
    PageHeader,
    StatusTag,
    DatePipeKv,
    DateTimePipeKv,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Khách ra vào" subtitle="Kiểm soát danh sách khách cư dân đăng ký trước và thực hiện check-in / check-out tại sảnh">
        <button nz-button nzType="primary" (click)="drawerOpen.set(true)">
          <kv-icon name="add" [size]="16" /> Ghi nhận khách tại sảnh
        </button>
      </kv-page-header>

      <div class="kv-table-card">
        <div class="toolbar">
          <nz-input-wrapper class="search">
            <kv-icon nzInputPrefix name="search" [size]="16" />
            <input nz-input placeholder="Tìm tên khách, căn hộ, SĐT, biển số..." [ngModel]="query()" (ngModelChange)="query.set($event)" />
          </nz-input-wrapper>
          <nz-select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" nzAllowClear nzPlaceHolder="Tất cả trạng thái" style="width: 190px">
            <nz-option nzValue="registered" nzLabel="Đã đăng ký" />
            <nz-option nzValue="checkedIn" nzLabel="Đang trong tòa" />
            <nz-option nzValue="checkedOut" nzLabel="Đã rời đi" />
            <nz-option nzValue="cancelled" nzLabel="Đã hủy" />
          </nz-select>
          <span class="kv-caption count">{{ filtered().length }} lượt khách</span>
        </div>

        <nz-table [nzData]="filtered()" [nzPageSize]="10">
          <thead>
            <tr>
              <th>Khách đến</th>
              <th>Căn hộ</th>
              <th>Ngày hẹn</th>
              <th>Biển số / Ghi chú</th>
              <th>Trạng thái</th>
              <th>Vào / Ra</th>
              <th class="kv-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            @for (g of filtered(); track g.id) {
              <tr>
                <td>
                  <strong>{{ g.fullName }}</strong>
                  <div class="kv-caption kv-num">{{ g.phone || g.idNumber || '—' }}</div>
                </td>
                <td>
                  <strong class="kv-num">{{ g.apartment }}</strong>
                  <div class="kv-caption">ĐK: {{ g.registeredBy }}</div>
                </td>
                <td class="kv-num">{{ g.visitDate | kvDate }}</td>
                <td>
                  <div>{{ g.plateNumber || 'Đi bộ' }}</div>
                  <div class="kv-caption">{{ g.note || '—' }}</div>
                </td>
                <td><kv-status [meta]="guestStatus[g.status]" /></td>
                <td class="kv-caption kv-num">
                  @if (g.checkInAt) { <div>Vào: {{ g.checkInAt | kvDateTime }}</div> }
                  @if (g.checkOutAt) { <div>Ra: {{ g.checkOutAt | kvDateTime }}</div> }
                  @if (!g.checkInAt && !g.checkOutAt) { — }
                </td>
                <td class="kv-right">
                  <div class="actions">
                    @if (g.status === 'registered') {
                      <button nz-button nzType="primary" nzSize="small" (click)="checkIn(g)">Check-in</button>
                      <button nz-button nzSize="small" nzDanger (click)="cancel(g)">Hủy</button>
                    } @else if (g.status === 'checkedIn') {
                      <button nz-button nzSize="small" (click)="checkOut(g)">Check-out</button>
                    } @else {
                      <span class="kv-caption">—</span>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </nz-table>
      </div>

      <nz-drawer
        [nzVisible]="drawerOpen()"
        nzTitle="Ghi nhận khách tại quầy bảo vệ"
        [nzWidth]="440"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Họ tên khách</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.fullName" name="fullName" placeholder="VD: Trần Minh Quân" /></nz-form-control>
            </nz-form-item>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label nzRequired>Mã căn hộ đến</nz-form-label>
                <nz-form-control><input nz-input [(ngModel)]="draft.apartment" name="apartment" placeholder="VD: A-05.03" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Số điện thoại</nz-form-label>
                <nz-form-control><input nz-input [(ngModel)]="draft.phone" name="phone" /></nz-form-control>
              </nz-form-item>
            </div>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label>CCCD</nz-form-label>
                <nz-form-control><input nz-input [(ngModel)]="draft.idNumber" name="idNumber" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Biển số xe</nz-form-label>
                <nz-form-control><input nz-input [(ngModel)]="draft.plateNumber" name="plateNumber" /></nz-form-control>
              </nz-form-item>
            </div>
            <nz-form-item>
              <nz-form-label>Ghi chú</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.note" name="note" placeholder="VD: Giao hàng / Khách thăm" /></nz-form-control>
            </nz-form-item>
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="saveAndCheckIn()">Ghi nhận & Check-in</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .toolbar {
      display: flex;
      align-items: center;
      gap: var(--kv-space-3);
      padding: var(--kv-space-4) var(--kv-space-6);
      border-bottom: 1px solid var(--kv-sand-soft);
      flex-wrap: wrap;
    }
    .search { width: 300px; }
    .count { margin-left: auto; }
    .actions { display: inline-flex; gap: var(--kv-space-2); }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: var(--kv-space-3); }
    .drawer-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class Guests {
  private readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);

  protected readonly guestStatus = GUEST_STATUS;
  protected readonly query = signal('');
  protected readonly statusFilter = signal<GuestStatus | null>(null);
  protected readonly drawerOpen = signal(false);

  protected draft = { fullName: '', apartment: '', phone: '', idNumber: '', plateNumber: '', note: '' };

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const st = this.statusFilter();
    return this.store.guestRecords().filter((g) => {
      if (st && g.status !== st) return false;
      if (!q) return true;
      return (
        g.fullName.toLowerCase().includes(q) ||
        g.apartment.toLowerCase().includes(q) ||
        (g.phone?.includes(q) ?? false) ||
        (g.plateNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  protected checkIn(g: GuestRecord) {
    this.store.updateGuestStatus(g.id, 'checkedIn');
    this.msg.success(`Đã check-in khách ${g.fullName} vào căn ${g.apartment}.`);
  }

  protected checkOut(g: GuestRecord) {
    this.store.updateGuestStatus(g.id, 'checkedOut');
    this.msg.success(`Đã check-out khách ${g.fullName}.`);
  }

  protected cancel(g: GuestRecord) {
    this.store.updateGuestStatus(g.id, 'cancelled');
    this.msg.info(`Đã hủy đăng ký của ${g.fullName}.`);
  }

  protected saveAndCheckIn() {
    if (!this.draft.fullName.trim() || !this.draft.apartment.trim()) {
      this.msg.warning('Vui lòng nhập họ tên khách và mã căn hộ.');
      return;
    }
    this.store.addGuest({
      id: `g${Date.now()}`,
      apartment: this.draft.apartment.trim().toUpperCase(),
      registeredBy: 'Bảo vệ sảnh',
      fullName: this.draft.fullName.trim(),
      phone: this.draft.phone.trim() || undefined,
      idNumber: this.draft.idNumber.trim() || undefined,
      plateNumber: this.draft.plateNumber.trim() || undefined,
      note: this.draft.note.trim() || undefined,
      visitDate: new Date(),
      status: 'checkedIn',
      checkInAt: new Date(),
    });
    this.msg.success('Đã ghi nhận và check-in khách thành công.');
    this.draft = { fullName: '', apartment: '', phone: '', idNumber: '', plateNumber: '', note: '' };
    this.drawerOpen.set(false);
  }
}
