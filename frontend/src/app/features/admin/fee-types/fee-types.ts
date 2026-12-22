import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTableModule } from 'ng-zorro-antd/table';

import { DemoStore } from '../../../core/api/demo-store';
import { FEE_CALC_LABEL, FeeCalcMethod, FeeType, VEHICLE_TYPE, VehicleType } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { VndPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-fee-types',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    NzSwitchModule,
    NzTableModule,
    Icon,
    PageHeader,
    StatusTag,
    VndPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Loại phí" subtitle="Cấu hình biểu giá phí quản lý, điện bậc thang, nước, gửi xe và phí cố định">
        <button nz-button nzType="primary" (click)="openForm()">
          <kv-icon name="add" [size]="16" /> Thêm loại phí
        </button>
      </kv-page-header>

      <div class="kv-table-card">
        <nz-table [nzData]="store.feeTypes()" [nzFrontPagination]="false" [nzShowPagination]="false">
          <thead>
            <tr>
              <th>Mã</th>
              <th>Tên loại phí</th>
              <th>Cách tính</th>
              <th class="kv-right">Đơn giá</th>
              <th>Đơn vị / Bậc thang</th>
              <th>Trạng thái</th>
              <th class="kv-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            @for (f of store.feeTypes(); track f.id) {
              <tr>
                <td><strong class="kv-num">{{ f.code }}</strong></td>
                <td>{{ f.name }}</td>
                <td>{{ calcLabel[f.calcMethod] }}</td>
                <td class="kv-right kv-num"><strong>{{ f.unitPrice | vnd }}</strong></td>
                <td>
                  <div>{{ f.unit }}</div>
                  @if (f.tiers) {
                    <div class="kv-caption kv-num">Bậc thang: {{ f.tiers }}</div>
                  }
                  @if (f.vehicleType) {
                    <div class="kv-caption">Áp dụng: {{ vehicleLabel[f.vehicleType] }}</div>
                  }
                </td>
                <td>
                  <kv-status [label]="f.active ? 'Đang áp dụng' : 'Tạm ngưng'" [tone]="f.active ? 'success' : 'neutral'" />
                </td>
                <td class="kv-right">
                  <div class="kv-row-actions">
                    <button nz-button nzType="text" nzSize="small" (click)="openForm(f)">
                      <kv-icon name="edit" [size]="16" />
                    </button>
                    <nz-switch [ngModel]="f.active" (ngModelChange)="toggleActive(f, $event)" nzSize="small" />
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </nz-table>
      </div>

      <nz-drawer
        [nzVisible]="drawerOpen()"
        [nzTitle]="editingId() ? 'Cập nhật loại phí' : 'Thêm loại phí mới'"
        [nzWidth]="480"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <div class="two-col">
              <nz-form-item>
                <nz-form-label nzRequired>Mã phí</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.code" name="code" [disabled]="!!editingId()" placeholder="VD: PQL" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Cách tính</nz-form-label>
                <nz-form-control>
                  <nz-select [(ngModel)]="draft.calcMethod" name="calcMethod">
                    @for (m of methods; track m) {
                      <nz-option [nzValue]="m" [nzLabel]="calcLabel[m]" />
                    }
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
            </div>
            <nz-form-item>
              <nz-form-label nzRequired>Tên loại phí</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.name" name="name" placeholder="VD: Phí quản lý vận hành" />
              </nz-form-control>
            </nz-form-item>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label nzRequired>Đơn giá (VND)</nz-form-label>
                <nz-form-control>
                  <nz-input-number [(ngModel)]="draft.unitPrice" name="unitPrice" [nzMin]="0" [nzStep]="1000" style="width: 100%" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Đơn vị</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.unit" name="unit" placeholder="VD: đ/m²/tháng" />
                </nz-form-control>
              </nz-form-item>
            </div>
            @if (draft.calcMethod === 'ELECTRIC_TIERED') {
              <nz-form-item>
                <nz-form-label>Cấu hình bậc thang (kWh:giá, 0 là bậc cuối)</nz-form-label>
                <nz-form-control>
                  <input nz-input [(ngModel)]="draft.tiers" name="tiers" placeholder="50:1984,50:2050,100:2380,100:2998,100:3350,0:3460" />
                </nz-form-control>
              </nz-form-item>
            }
            @if (draft.calcMethod === 'PER_VEHICLE') {
              <nz-form-item>
                <nz-form-label>Loại xe áp dụng</nz-form-label>
                <nz-form-control>
                  <nz-select [(ngModel)]="draft.vehicleType" name="vehicleType">
                    @for (v of vehicleTypes; track v) {
                      <nz-option [nzValue]="v" [nzLabel]="vehicleLabel[v]" />
                    }
                  </nz-select>
                </nz-form-control>
              </nz-form-item>
            }
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="save()">Lưu biểu giá</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--kv-space-3);
    }
    .drawer-foot {
      display: flex;
      justify-content: flex-end;
      gap: var(--kv-space-2);
    }
  `,
})
export class FeeTypes {
  protected readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);

  protected readonly calcLabel = FEE_CALC_LABEL;
  protected readonly methods: FeeCalcMethod[] = ['FIXED', 'PER_M2', 'ELECTRIC_TIERED', 'METERED', 'PER_VEHICLE'];
  protected readonly vehicleLabel = VEHICLE_TYPE;
  protected readonly vehicleTypes: VehicleType[] = ['motorbike', 'car', 'bicycle', 'electricBike'];

  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected draft: Omit<FeeType, 'id'> = {
    code: '',
    name: '',
    calcMethod: 'FIXED',
    unitPrice: 0,
    unit: 'đ/tháng',
    active: true,
  };

  protected openForm(f?: FeeType) {
    if (f) {
      this.editingId.set(f.id);
      this.draft = { ...f };
    } else {
      this.editingId.set(null);
      this.draft = { code: '', name: '', calcMethod: 'FIXED', unitPrice: 50000, unit: 'đ/căn/tháng', active: true };
    }
    this.drawerOpen.set(true);
  }

  protected save() {
    if (!this.draft.code.trim() || !this.draft.name.trim()) {
      this.msg.warning('Vui lòng nhập mã phí và tên loại phí.');
      return;
    }
    if (this.editingId()) {
      this.store.updateFeeType(this.editingId()!, { ...this.draft });
      this.msg.success('Đã cập nhật loại phí.');
    } else {
      this.store.addFeeType({ id: `f${Date.now()}`, ...this.draft, code: this.draft.code.trim().toUpperCase() });
      this.msg.success('Đã thêm loại phí mới.');
    }
    this.drawerOpen.set(false);
  }

  protected toggleActive(f: FeeType, active: boolean) {
    this.store.updateFeeType(f.id, { active });
    this.msg.info(`${f.name}: ${active ? 'đang áp dụng' : 'tạm ngưng'}.`);
  }
}
