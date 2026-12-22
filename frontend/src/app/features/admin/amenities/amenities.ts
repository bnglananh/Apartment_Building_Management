import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

import { DemoStore } from '../../../core/api/demo-store';
import { Amenity, BOOKING_STATUS } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { VndPipe } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-amenities',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzInputNumberModule,
    NzSwitchModule,
    NzTableModule,
    NzTabsModule,
    Icon,
    PageHeader,
    StatusTag,
    VndPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Tiện ích nội khu" subtitle="Quản lý danh mục tiện ích, khung giờ hoạt động và lịch đặt của cư dân">
        <button nz-button nzType="primary" (click)="openForm()">
          <kv-icon name="add" [size]="16" /> Thêm tiện ích
        </button>
      </kv-page-header>

      <nz-tabs>
        <nz-tab nzTitle="Danh mục tiện ích">
          <div class="grid">
            @for (a of store.amenities(); track a.id; let i = $index) {
              <div class="kv-card kv-stagger" [style.--i]="i">
                <div class="head">
                  <div>
                    <h2 class="kv-h2">{{ a.name }}</h2>
                    <div class="kv-caption">{{ a.location }}</div>
                  </div>
                  <kv-status [label]="a.active ? 'Đang mở' : 'Tạm đóng'" [tone]="a.active ? 'success' : 'neutral'" />
                </div>
                <p class="desc">{{ a.description }}</p>
                <div class="meta">
                  <span>Giờ mở cửa: <strong class="kv-num">{{ a.openTime }} – {{ a.closeTime }}</strong></span>
                  <span>Tối đa: <strong class="kv-num">{{ a.maxHours }} giờ/lượt</strong></span>
                  <span>Phí: <strong class="kv-num">{{ a.pricePerHour ? (a.pricePerHour | vnd) + '/giờ' : 'Miễn phí' }}</strong></span>
                </div>
                <div class="foot">
                  <nz-switch [ngModel]="a.active" (ngModelChange)="toggle(a, $event)" nzSize="small" />
                  <button nz-button nzSize="small" (click)="openForm(a)">
                    <kv-icon name="edit" [size]="14" /> Chỉnh sửa
                  </button>
                </div>
              </div>
            }
          </div>
        </nz-tab>

        <nz-tab [nzTitle]="'Lịch đặt (' + store.amenityBookings().length + ')'">
          <div class="kv-table-card">
            <nz-table [nzData]="store.amenityBookings()" [nzPageSize]="10">
              <thead>
                <tr>
                  <th>Tiện ích</th>
                  <th>Căn hộ / Người đặt</th>
                  <th>Ngày</th>
                  <th>Khung giờ</th>
                  <th>Ghi chú</th>
                  <th>Trạng thái</th>
                  <th class="kv-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                @for (b of store.amenityBookings(); track b.id) {
                  <tr>
                    <td><strong>{{ b.amenityName }}</strong></td>
                    <td>
                      <strong class="kv-num">{{ b.apartment }}</strong>
                      <div class="kv-caption">{{ b.userName }}</div>
                    </td>
                    <td class="kv-num">{{ b.date }}</td>
                    <td class="kv-num"><strong>{{ b.startTime }} – {{ b.endTime }}</strong></td>
                    <td class="kv-secondary">{{ b.note || '—' }}</td>
                    <td><kv-status [meta]="bookingStatus[b.status]" /></td>
                    <td class="kv-right">
                      @if (b.status === 'confirmed') {
                        <button nz-button nzSize="small" nzDanger (click)="cancelBooking(b.id)">Hủy lịch</button>
                      } @else {
                        <span class="kv-caption">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </nz-table>
          </div>
        </nz-tab>
      </nz-tabs>

      <nz-drawer
        [nzVisible]="drawerOpen()"
        [nzTitle]="editingId() ? 'Chỉnh sửa tiện ích' : 'Thêm tiện ích mới'"
        [nzWidth]="460"
        (nzOnClose)="drawerOpen.set(false)"
        [nzFooter]="footerTpl"
      >
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Tên tiện ích</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.name" name="name" placeholder="VD: Hồ bơi tầng 3" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Vị trí</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.location" name="location" placeholder="VD: Tầng 3 · Khối đế" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Mô tả</nz-form-label>
              <nz-form-control><textarea nz-input [(ngModel)]="draft.description" name="description" rows="3"></textarea></nz-form-control>
            </nz-form-item>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label>Giờ mở cửa</nz-form-label>
                <nz-form-control><input nz-input [(ngModel)]="draft.openTime" name="openTime" placeholder="06:00" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Giờ đóng cửa</nz-form-label>
                <nz-form-control><input nz-input [(ngModel)]="draft.closeTime" name="closeTime" placeholder="22:00" /></nz-form-control>
              </nz-form-item>
            </div>
            <div class="two-col">
              <nz-form-item>
                <nz-form-label>Tối đa (giờ/lượt)</nz-form-label>
                <nz-form-control><nz-input-number [(ngModel)]="draft.maxHours" name="maxHours" [nzMin]="1" [nzMax]="8" style="width: 100%" /></nz-form-control>
              </nz-form-item>
              <nz-form-item>
                <nz-form-label>Phí (VND/giờ)</nz-form-label>
                <nz-form-control><nz-input-number [(ngModel)]="draft.pricePerHour" name="pricePerHour" [nzMin]="0" [nzStep]="10000" style="width: 100%" /></nz-form-control>
              </nz-form-item>
            </div>
          </form>
        </ng-container>
        <ng-template #footerTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="save()">Lưu tiện ích</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: var(--kv-space-4);
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--kv-space-3);
      margin-bottom: var(--kv-space-2);
    }
    .desc {
      margin: 0 0 var(--kv-space-4);
      color: var(--kv-text-secondary);
      line-height: 1.5;
    }
    .meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: var(--kv-space-3);
      background: var(--kv-linen);
      border-radius: var(--kv-radius-control);
      font-size: 13px;
      margin-bottom: var(--kv-space-4);
    }
    .foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: var(--kv-space-3); }
    .drawer-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class Amenities {
  protected readonly store = inject(DemoStore);
  private readonly msg = inject(NzMessageService);

  protected readonly bookingStatus = BOOKING_STATUS;
  protected readonly drawerOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected draft: Omit<Amenity, 'id'> = {
    name: '',
    description: '',
    location: '',
    openTime: '06:00',
    closeTime: '22:00',
    maxHours: 2,
    pricePerHour: 0,
    active: true,
  };

  protected openForm(a?: Amenity) {
    if (a) {
      this.editingId.set(a.id);
      this.draft = { ...a };
    } else {
      this.editingId.set(null);
      this.draft = { name: '', description: '', location: '', openTime: '06:00', closeTime: '22:00', maxHours: 2, pricePerHour: 0, active: true };
    }
    this.drawerOpen.set(true);
  }

  protected save() {
    if (!this.draft.name.trim() || !this.draft.location.trim()) {
      this.msg.warning('Vui lòng nhập tên và vị trí tiện ích.');
      return;
    }
    if (this.editingId()) {
      this.store.updateAmenity(this.editingId()!, { ...this.draft });
      this.msg.success('Đã cập nhật tiện ích.');
    } else {
      this.store.addAmenity({ id: `am${Date.now()}`, ...this.draft });
      this.msg.success('Đã thêm tiện ích mới.');
    }
    this.drawerOpen.set(false);
  }

  protected toggle(a: Amenity, active: boolean) {
    this.store.updateAmenity(a.id, { active });
    this.msg.info(`${a.name}: ${active ? 'đang mở' : 'tạm đóng'}.`);
  }

  protected cancelBooking(id: string) {
    this.store.cancelBooking(id);
    this.msg.info('Đã hủy lịch đặt.');
  }
}
