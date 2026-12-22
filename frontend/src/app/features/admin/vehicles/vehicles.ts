import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';

import { DemoStore } from '../../../core/api/demo-store';
import { VEHICLE_STATUS, VEHICLE_TYPE, VehicleRecord, VehicleStatus } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-vehicles',
  imports: [
    FormsModule,
    NzButtonModule,
    NzFormModule,
    NzInputModule,
    NzModalModule,
    NzSelectModule,
    NzTableModule,
    Icon,
    PageHeader,
    StatusTag,
    DatePipeKv,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Quản lý xe & thẻ gửi xe" subtitle="Duyệt đăng ký phương tiện, cấp mã thẻ từ hoặc từ chối kèm lý do" />

      <div class="kv-table-card">
        <div class="toolbar">
          <nz-input-wrapper class="search">
            <kv-icon nzInputPrefix name="search" [size]="16" />
            <input nz-input placeholder="Tìm biển số, căn hộ, chủ xe, mã thẻ..." [ngModel]="query()" (ngModelChange)="query.set($event)" />
          </nz-input-wrapper>
          <nz-select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" nzAllowClear nzPlaceHolder="Tất cả trạng thái" style="width: 180px">
            <nz-option nzValue="pending" nzLabel="Chờ duyệt" />
            <nz-option nzValue="approved" nzLabel="Đã duyệt" />
            <nz-option nzValue="rejected" nzLabel="Từ chối" />
          </nz-select>
          <span class="kv-caption count">{{ filtered().length }} phương tiện</span>
        </div>

        <nz-table [nzData]="filtered()" [nzPageSize]="10">
          <thead>
            <tr>
              <th>Biển số</th>
              <th>Loại & mẫu xe</th>
              <th>Căn hộ / Chủ xe</th>
              <th>Mã thẻ từ</th>
              <th>Trạng thái</th>
              <th>Ngày ĐK</th>
              <th class="kv-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            @for (v of filtered(); track v.id) {
              <tr>
                <td><strong class="kv-num">{{ v.plateNumber }}</strong></td>
                <td>
                  <div>{{ vehicleType[v.vehicleType] }} · {{ v.brand }}</div>
                  <div class="kv-caption">Màu: {{ v.color }}</div>
                </td>
                <td>
                  <strong class="kv-num">{{ v.apartment }}</strong>
                  <div class="kv-caption">{{ v.ownerName }}</div>
                </td>
                <td class="kv-num">{{ v.cardNumber || '—' }}</td>
                <td>
                  <kv-status [meta]="vehicleStatus[v.status]" />
                  @if (v.rejectReason) {
                    <div class="kv-caption">{{ v.rejectReason }}</div>
                  }
                </td>
                <td class="kv-num kv-secondary">{{ v.createdAt | kvDate }}</td>
                <td class="kv-right">
                  @if (v.status === 'pending') {
                    <div class="actions">
                      <button nz-button nzType="primary" nzSize="small" (click)="openApprove(v)">Duyệt</button>
                      <button nz-button nzSize="small" nzDanger (click)="openReject(v)">Từ chối</button>
                    </div>
                  } @else {
                    <span class="kv-caption">Đã xử lý</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </nz-table>
      </div>

      <nz-modal
        [nzVisible]="approveModalOpen()"
        nzTitle="Duyệt đăng ký xe & cấp thẻ từ"
        (nzOnCancel)="approveModalOpen.set(false)"
        (nzOnOk)="confirmApprove()"
        nzOkText="Xác nhận duyệt"
        nzCancelText="Hủy"
      >
        <ng-container *nzModalContent>
          @if (selected(); as v) {
            <p>Cấp thẻ gửi xe cho <strong>{{ v.plateNumber }}</strong> ({{ v.brand }}) — căn <strong>{{ v.apartment }}</strong>.</p>
            <nz-form-item>
              <nz-form-label nzRequired>Mã thẻ từ</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="cardNumber" placeholder="VD: KV-M-0299" />
              </nz-form-control>
            </nz-form-item>
          }
        </ng-container>
      </nz-modal>

      <nz-modal
        [nzVisible]="rejectModalOpen()"
        nzTitle="Từ chối đăng ký xe"
        (nzOnCancel)="rejectModalOpen.set(false)"
        (nzOnOk)="confirmReject()"
        nzOkText="Xác nhận từ chối"
        [nzOkDanger]="true"
        nzCancelText="Hủy"
      >
        <ng-container *nzModalContent>
          @if (selected(); as v) {
            <p>Nhập lý do từ chối cho biển số <strong>{{ v.plateNumber }}</strong> (căn {{ v.apartment }}):</p>
            <textarea nz-input [(ngModel)]="rejectReason" rows="3" placeholder="VD: Thiếu giấy đăng ký xe hoặc ảnh mờ..."></textarea>
          }
        </ng-container>
      </nz-modal>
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
    .actions {
      display: inline-flex;
      gap: var(--kv-space-2);
    }
  `,
})
export class Vehicles {
  private readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);

  protected readonly vehicleType = VEHICLE_TYPE;
  protected readonly vehicleStatus = VEHICLE_STATUS;

  protected readonly query = signal('');
  protected readonly statusFilter = signal<VehicleStatus | null>(null);
  protected readonly selected = signal<VehicleRecord | null>(null);
  protected readonly approveModalOpen = signal(false);
  protected readonly rejectModalOpen = signal(false);

  protected cardNumber = '';
  protected rejectReason = '';

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const st = this.statusFilter();
    return this.store.vehicleRecords().filter((v) => {
      if (st && v.status !== st) return false;
      if (!q) return true;
      return (
        v.plateNumber.toLowerCase().includes(q) ||
        v.apartment.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        (v.cardNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  protected openApprove(v: VehicleRecord) {
    this.selected.set(v);
    this.cardNumber = `KV-${v.vehicleType === 'car' ? 'C' : 'M'}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    this.approveModalOpen.set(true);
  }

  protected confirmApprove() {
    const v = this.selected();
    if (!v || !this.cardNumber.trim()) {
      this.msg.warning('Vui lòng nhập mã thẻ từ.');
      return;
    }
    this.store.reviewVehicle(v.id, 'approved', this.cardNumber.trim());
    this.msg.success(`Đã duyệt xe ${v.plateNumber} · Thẻ ${this.cardNumber}.`);
    this.approveModalOpen.set(false);
  }

  protected openReject(v: VehicleRecord) {
    this.selected.set(v);
    this.rejectReason = '';
    this.rejectModalOpen.set(true);
  }

  protected confirmReject() {
    const v = this.selected();
    if (!v || !this.rejectReason.trim()) {
      this.msg.warning('Vui lòng nhập lý do từ chối.');
      return;
    }
    this.store.reviewVehicle(v.id, 'rejected', undefined, this.rejectReason.trim());
    this.msg.info(`Đã từ chối đăng ký xe ${v.plateNumber}.`);
    this.rejectModalOpen.set(false);
  }
}
