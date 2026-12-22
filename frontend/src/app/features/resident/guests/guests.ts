import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { GUEST_STATUS } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DatePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-guests',
  imports: [FormsModule, NzButtonModule, NzDrawerModule, NzFormModule, NzInputModule, Icon, PageHeader, StatusTag, DatePipeKv],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Đăng ký khách đến" subtitle="Đăng ký trước cho người thân, khách hoặc nhân viên giao lắp để bảo vệ hỗ trợ vào sảnh nhanh">
        <button nz-button nzType="primary" (click)="drawerOpen.set(true)">
          <kv-icon name="add" [size]="16" /> Đăng ký khách
        </button>
      </kv-page-header>

      <div class="list">
        @for (g of myGuests(); track g.id; let i = $index) {
          <article class="kv-card kv-stagger row" [style.--i]="i">
            <div>
              <div class="top">
                <strong class="kv-h2">{{ g.fullName }}</strong>
                <kv-status [meta]="guestStatus[g.status]" />
              </div>
              <div class="kv-caption kv-num">
                Ngày hẹn: {{ g.visitDate | kvDate }} · SĐT: {{ g.phone || '—' }} · Xe: {{ g.plateNumber || 'Đi bộ' }}
              </div>
              @if (g.note) { <p class="note">{{ g.note }}</p> }
            </div>
            @if (g.status === 'registered') {
              <button nz-button nzSize="small" nzDanger (click)="cancel(g.id)">Hủy hẹn</button>
            }
          </article>
        }
      </div>

      <nz-drawer [nzVisible]="drawerOpen()" nzTitle="Đăng ký khách đến thăm" [nzWidth]="440" (nzOnClose)="drawerOpen.set(false)" [nzFooter]="footTpl">
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Họ tên khách</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.fullName" name="fullName" placeholder="VD: Lê Hoàng Nam" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Số điện thoại</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.phone" name="phone" placeholder="0909 123 456" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Biển số xe (nếu có)</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.plateNumber" name="plateNumber" placeholder="59P1-223.18" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label>Ghi chú</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.note" name="note" placeholder="VD: Người thân ghé thăm / giao hàng" /></nz-form-control>
            </nz-form-item>
          </form>
        </ng-container>
        <ng-template #footTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="submit()">Xác nhận đăng ký</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .row { display: flex; justify-content: space-between; align-items: center; gap: var(--kv-space-4); flex-wrap: wrap; }
    .top { display: flex; align-items: center; gap: var(--kv-space-3); margin-bottom: 4px; }
    .note { margin: 6px 0 0; color: var(--kv-text-secondary); font-size: 13px; }
    .drawer-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class ResidentGuests {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly guestStatus = GUEST_STATUS;
  protected readonly drawerOpen = signal(false);
  protected draft = { fullName: '', phone: '', plateNumber: '', note: '' };

  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || 'A-05.03');
  protected readonly myGuests = computed(() => this.store.guestRecords().filter((g) => g.apartment === this.apt()));

  protected submit() {
    if (!this.draft.fullName.trim()) {
      this.msg.warning('Vui lòng nhập họ tên khách.');
      return;
    }
    this.store.addGuest({
      id: `g${Date.now()}`,
      apartment: this.apt(),
      registeredBy: this.auth.currentUser()?.fullName || 'Nguyễn Văn Minh',
      fullName: this.draft.fullName.trim(),
      phone: this.draft.phone.trim() || undefined,
      plateNumber: this.draft.plateNumber.trim() || undefined,
      note: this.draft.note.trim() || undefined,
      visitDate: new Date(),
      status: 'registered',
    });
    this.msg.success('Đã đăng ký khách thành công.');
    this.draft = { fullName: '', phone: '', plateNumber: '', note: '' };
    this.drawerOpen.set(false);
  }

  protected cancel(id: string) {
    this.store.updateGuestStatus(id, 'cancelled');
    this.msg.info('Đã hủy đăng ký khách.');
  }
}
