import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';

import { AppStore } from '../../../core/api/app-store';
import { Building } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';

@Component({
  selector: 'kv-buildings',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzModalModule,
    NzTableModule,
    Icon,
    PageHeader,
    StatusTag,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Tòa nhà" subtitle="Quản lý danh sách tòa nhà, số tầng và tỷ lệ lấp đầy căn hộ">
        <button nz-button nzType="primary" (click)="openForm()">
          <kv-icon name="add" [size]="16" /> Thêm tòa nhà
        </button>
      </kv-page-header>

      <div class="summary-grid">
        @for (row of rows(); track row.building.code; let i = $index) {
          <div class="kv-card kv-stagger" [style.--i]="i">
            <div class="bld-head">
              <div>
                <div class="kv-overline">Mã tòa {{ row.building.code }}</div>
                <h2 class="kv-h2">{{ row.building.name }}</h2>
              </div>
              <kv-status [label]="row.rate + '% lấp đầy'" tone="success" />
            </div>
            <p class="kv-caption addr">{{ row.building.address || 'Đường Khuông Việt, Q. Tân Phú, TP.HCM' }}</p>
            <div class="stats">
              <div>
                <span class="kv-caption">Số tầng</span>
                <strong class="kv-num">{{ row.building.floors }}</strong>
              </div>
              <div>
                <span class="kv-caption">Căn / tầng</span>
                <strong class="kv-num">{{ row.building.perFloor }}</strong>
              </div>
              <div>
                <span class="kv-caption">Tổng căn</span>
                <strong class="kv-num">{{ row.total }}</strong>
              </div>
              <div>
                <span class="kv-caption">Đang ở</span>
                <strong class="kv-num">{{ row.occupied }}</strong>
              </div>
            </div>
            <div class="track"><span [style.width.%]="row.rate"></span></div>
            <div class="card-actions">
              <button nz-button nzSize="small" (click)="openForm(row.building)">
                <kv-icon name="edit" [size]="14" /> Chỉnh sửa
              </button>
              <button nz-button nzSize="small" nzDanger (click)="confirmDelete(row.building)">
                <kv-icon name="trash" [size]="14" /> Xóa
              </button>
            </div>
          </div>
        }
      </div>

      <div class="kv-table-card">
        <nz-table [nzData]="rows()" [nzFrontPagination]="false" [nzShowPagination]="false">
          <thead>
            <tr>
              <th>Mã tòa</th>
              <th>Tên tòa</th>
              <th>Địa chỉ</th>
              <th class="kv-right">Số tầng</th>
              <th class="kv-right">Tổng căn</th>
              <th class="kv-right">Đang ở</th>
              <th class="kv-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.building.code) {
              <tr>
                <td><strong class="kv-num">{{ row.building.code }}</strong></td>
                <td>{{ row.building.name }}</td>
                <td class="kv-secondary">{{ row.building.address || '—' }}</td>
                <td class="kv-right kv-num">{{ row.building.floors }}</td>
                <td class="kv-right kv-num">{{ row.total }}</td>
                <td class="kv-right kv-num">{{ row.occupied }}</td>
                <td class="kv-right">
                  <div class="kv-row-actions">
                    <button nz-button nzType="text" nzSize="small" (click)="openForm(row.building)">
                      <kv-icon name="edit" [size]="16" />
                    </button>
                    <button nz-button nzType="text" nzSize="small" nzDanger (click)="confirmDelete(row.building)">
                      <kv-icon name="trash" [size]="16" />
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </nz-table>
      </div>

      <nz-drawer
        [nzVisible]="drawerOpen()"
        [nzTitle]="editingCode() ? 'Chỉnh sửa tòa nhà' : 'Thêm tòa nhà mới'"
        [nzWidth]="440"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Mã tòa</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.code" name="code" [disabled]="!!editingCode()" placeholder="VD: C" />
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Tên tòa nhà</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.name" name="name" placeholder="VD: Block C" />
              </nz-form-control>
            </nz-form-item>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label nzRequired>Số tầng</nz-form-label>
                <nz-form-control>
                  <nz-input-number [(ngModel)]="draft.floors" name="floors" [nzMin]="1" [nzMax]="60" style="width: 100%" />
                </nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label nzRequired>Số căn / tầng</nz-form-label>
                <nz-form-control>
                  <nz-input-number [(ngModel)]="draft.perFloor" name="perFloor" [nzMin]="1" [nzMax]="30" style="width: 100%" />
                </nz-form-control>
              </nz-form-item>
            </div>
            <nz-form-item>
              <nz-form-label>Địa chỉ</nz-form-label>
              <nz-form-control>
                <input nz-input [(ngModel)]="draft.address" name="address" placeholder="Số nhà, đường, phường, quận" />
              </nz-form-control>
            </nz-form-item>
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="save()">Lưu tòa nhà</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: var(--kv-space-4);
      margin-bottom: var(--kv-space-6);
    }
    .bld-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--kv-space-3);
    }
    .addr {
      margin: var(--kv-space-2) 0 var(--kv-space-4);
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--kv-space-2);
      margin-bottom: var(--kv-space-3);
      div {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      strong {
        font-size: 16px;
        color: var(--kv-espresso);
      }
    }
    .track {
      height: 6px;
      background: var(--kv-linen);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: var(--kv-space-4);
      span {
        display: block;
        height: 100%;
        background: var(--kv-gold);
        border-radius: 3px;
      }
    }
    .card-actions {
      display: flex;
      gap: var(--kv-space-2);
      justify-content: flex-end;
    }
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
export class Buildings {
  private readonly store = inject(AppStore);
  private readonly msg = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  protected readonly drawerOpen = signal(false);
  protected readonly editingCode = signal<string | null>(null);
  protected draft: Building = { code: 'KV', name: 'Chung cư Khuông Việt', floors: 16, perFloor: 14, address: '' };

  protected readonly rows = computed(() => {
    const apts = this.store.apartments();
    return this.store.buildingList().map((building) => {
      const inBld = apts.filter((a) => a.building === building.code);
      const total = inBld.length || building.floors * building.perFloor;
      const occupied = inBld.filter((a) => a.status === 'occupied').length;
      const rate = total ? Math.round((occupied / total) * 100) : 0;
      return { building, total, occupied, rate };
    });
  });

  protected openForm(b?: Building) {
    if (b) {
      this.editingCode.set(b.code);
      this.draft = { ...b };
    } else {
      this.editingCode.set(null);
      this.draft = { code: '', name: '', floors: 20, perFloor: 8, address: 'Đường Khuông Việt, P. Phú Trung, Q. Tân Phú, TP.HCM' };
    }
    this.drawerOpen.set(true);
  }

  protected save() {
    const code = this.draft.code.trim().toUpperCase();
    const name = this.draft.name.trim();
    if (!code || !name) {
      this.msg.warning('Vui lòng nhập mã tòa và tên tòa nhà.');
      return;
    }
    if (this.editingCode()) {
      this.store.updateBuilding(this.editingCode()!, { ...this.draft, code, name });
      this.msg.success(`Đã cập nhật ${name}.`);
    } else {
      if (this.store.buildingList().some((b) => b.code === code)) {
        this.msg.error(`Mã tòa ${code} đã tồn tại.`);
        return;
      }
      this.store.addBuilding({ ...this.draft, code, name });
      this.msg.success(`Đã thêm ${name}.`);
    }
    this.drawerOpen.set(false);
  }

  protected confirmDelete(b: Building) {
    this.modal.confirm({
      nzTitle: `Xóa tòa ${b.name}?`,
      nzContent: 'Thao tác này chỉ xóa tòa nhà chưa có dữ liệu ràng buộc.',
      nzOkText: 'Xóa',
      nzOkDanger: true,
      nzCancelText: 'Hủy',
      nzOnOk: () => {
        this.store.removeBuilding(b.code);
        this.msg.success(`Đã xóa ${b.name}.`);
      },
    });
  }
}
