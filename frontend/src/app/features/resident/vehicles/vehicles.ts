import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { VEHICLE_STATUS, VEHICLE_TYPE, VehicleType } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';

@Component({
  selector: 'kv-resident-vehicles',
  imports: [FormsModule, NzButtonModule, NzDrawerModule, NzFormModule, NzInputModule, NzSelectModule, Icon, PageHeader, StatusTag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Xe & thẻ gửi xe" [subtitle]="'Danh sách phương tiện đăng ký của căn hộ ' + apt()">
        <button nz-button nzType="primary" (click)="drawerOpen.set(true)">
          <kv-icon name="add" [size]="16" /> Đăng ký xe mới
        </button>
      </kv-page-header>

      <div class="grid">
        @for (v of myVehicles(); track v.id; let i = $index) {
          <article class="kv-card kv-stagger" [style.--i]="i">
            <div class="top">
              <div>
                <div class="kv-overline">{{ vehicleType[v.vehicleType] }}</div>
                <h2 class="kv-h2 kv-num">{{ v.plateNumber }}</h2>
              </div>
              <kv-status [meta]="vehicleStatus[v.status]" />
            </div>
            <div class="meta">
              <div><span class="kv-caption">Mẫu xe:</span> {{ v.brand }} ({{ v.color }})</div>
              <div><span class="kv-caption">Chủ xe:</span> {{ v.ownerName }}</div>
              @if (v.cardNumber) {
                <div><span class="kv-caption">Mã thẻ từ:</span> <strong class="kv-num">{{ v.cardNumber }}</strong></div>
              }
              @if (v.rejectReason) {
                <div class="reject">Lý do từ chối: {{ v.rejectReason }}</div>
              }
            </div>
          </article>
        }
      </div>

      <nz-drawer [nzVisible]="drawerOpen()" nzTitle="Đăng ký phương tiện mới" [nzWidth]="440" (nzOnClose)="drawerOpen.set(false)" [nzFooter]="footTpl">
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Loại xe</nz-form-label>
              <nz-form-control>
                <nz-select [(ngModel)]="draft.vehicleType" name="vehicleType">
                  @for (t of types; track t) {
                    <nz-option [nzValue]="t" [nzLabel]="vehicleType[t]" />
                  }
                </nz-select>
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Biển số xe</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.plateNumber" name="plateNumber" placeholder="VD: 59P2-123.45" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Hãng & dòng xe</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.brand" name="brand" placeholder="VD: Honda Air Blade" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Màu sơn</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.color" name="color" placeholder="VD: Đen" /></nz-form-control>
            </nz-form-item>
          </form>
        </ng-container>
        <ng-template #footTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="submit()">Gửi đăng ký</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--kv-space-4); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--kv-space-3); margin-bottom: var(--kv-space-3); }
    .meta { display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
    .reject { color: var(--kv-error); font-size: 13px; margin-top: 4px; }
    .drawer-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class ResidentVehicles {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly vehicleType = VEHICLE_TYPE;
  protected readonly vehicleStatus = VEHICLE_STATUS;
  protected readonly types: VehicleType[] = ['motorbike', 'car', 'electricBike', 'bicycle'];
  protected readonly drawerOpen = signal(false);

  protected draft: { vehicleType: VehicleType; plateNumber: string; brand: string; color: string } = {
    vehicleType: 'motorbike',
    plateNumber: '',
    brand: '',
    color: '',
  };

  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || 'A-05.03');
  protected readonly myVehicles = computed(() => this.store.vehicleRecords().filter((v) => v.apartment === this.apt()));

  protected submit() {
    if (!this.draft.plateNumber.trim() || !this.draft.brand.trim()) {
      this.msg.warning('Vui lòng nhập biển số và dòng xe.');
      return;
    }
    this.store.addVehicle({
      id: `v${Date.now()}`,
      apartment: this.apt(),
      vehicleType: this.draft.vehicleType,
      plateNumber: this.draft.plateNumber.trim().toUpperCase(),
      brand: this.draft.brand.trim(),
      color: this.draft.color.trim() || 'Chưa rõ',
      ownerName: this.auth.currentUser()?.fullName || 'Nguyễn Văn Minh',
      status: 'pending',
      createdAt: new Date(),
    });
    this.msg.success('Đã gửi đăng ký xe. Bảo vệ sẽ duyệt và cấp thẻ từ.');
    this.draft = { vehicleType: 'motorbike', plateNumber: '', brand: '', color: '' };
    this.drawerOpen.set(false);
  }
}
