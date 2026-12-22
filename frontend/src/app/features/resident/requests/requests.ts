import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzRateModule } from 'ng-zorro-antd/rate';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { DemoStore } from '../../../core/api/demo-store';
import { AuthService } from '../../../core/auth/auth.service';
import { MaintenanceRequest, REQUEST_CATEGORIES, REQUEST_STATUS, RequestCategory } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DateTimePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-requests',
  imports: [
    FormsModule,
    NzButtonModule,
    NzDrawerModule,
    NzFormModule,
    NzInputModule,
    NzRateModule,
    NzSelectModule,
    Icon,
    PageHeader,
    StatusTag,
    DateTimePipeKv,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Phản ánh & sửa chữa" subtitle="Gửi yêu cầu bảo trì, theo dõi tiến độ xử lý và đánh giá sau khi hoàn thành">
        <button nz-button nzType="primary" (click)="drawerOpen.set(true)">
          <kv-icon name="add" [size]="16" /> Gửi phản ánh mới
        </button>
      </kv-page-header>

      <div class="list">
        @for (r of myRequests(); track r.code; let i = $index) {
          <article class="kv-card kv-stagger item" [style.--i]="i">
            <div class="top">
              <div>
                <span class="kv-caption kv-num">{{ r.code }} · {{ r.category }}</span>
                <h2 class="kv-h2">{{ r.title }}</h2>
              </div>
              <kv-status [meta]="requestStatus[r.status]" />
            </div>
            <p class="kv-secondary">{{ r.description }}</p>

            <div class="timeline">
              @for (ev of r.history; track ev.at) {
                <div class="tl-step">
                  <span class="tl-dot"></span>
                  <strong>{{ requestStatus[ev.status].label }}</strong>
                  <span class="kv-caption kv-num">{{ ev.at | kvDateTime }}</span>
                  @if (ev.note) { <span class="kv-caption">— {{ ev.note }}</span> }
                </div>
              }
            </div>

            <div class="foot">
              @if (r.status === 'newly') {
                <button nz-button nzSize="small" nzDanger (click)="cancel(r)">Hủy phản ánh</button>
              }
              @if (r.status === 'done') {
                <div class="rate">
                  <span class="kv-caption">Đánh giá dịch vụ:</span>
                  <nz-rate [ngModel]="r.rating || 0" (ngModelChange)="rate(r, $event)" />
                </div>
              }
            </div>
          </article>
        }
      </div>

      <nz-drawer [nzVisible]="drawerOpen()" nzTitle="Gửi phản ánh / yêu cầu sửa chữa" [nzWidth]="460" (nzOnClose)="drawerOpen.set(false)" [nzFooter]="footTpl">
        <ng-container *nzDrawerContent>
          <form nz-form nzLayout="vertical">
            <nz-form-item>
              <nz-form-label nzRequired>Danh mục</nz-form-label>
              <nz-form-control>
                <nz-select [(ngModel)]="draft.category" name="category">
                  @for (c of categories; track c) {
                    <nz-option [nzValue]="c" [nzLabel]="c" />
                  }
                </nz-select>
              </nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Tiêu đề</nz-form-label>
              <nz-form-control><input nz-input [(ngModel)]="draft.title" name="title" placeholder="VD: Rò rỉ nước dưới chậu rửa bếp" /></nz-form-control>
            </nz-form-item>
            <nz-form-item>
              <nz-form-label nzRequired>Mô tả chi tiết</nz-form-label>
              <nz-form-control><textarea nz-input [(ngModel)]="draft.description" name="description" rows="4" placeholder="Mô tả tình trạng và khung giờ thuận tiện để kỹ thuật kiểm tra..."></textarea></nz-form-control>
            </nz-form-item>
          </form>
        </ng-container>
        <ng-template #footTpl>
          <div class="drawer-foot">
            <button nz-button (click)="drawerOpen.set(false)">Hủy</button>
            <button nz-button nzType="primary" (click)="submit()">Gửi phản ánh</button>
          </div>
        </ng-template>
      </nz-drawer>
    </div>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--kv-space-3); margin-bottom: var(--kv-space-2); }
    .timeline { display: flex; flex-direction: column; gap: 6px; padding: var(--kv-space-3); background: var(--kv-linen); border-radius: var(--kv-radius-control); margin: var(--kv-space-3) 0; }
    .tl-step { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; }
    .tl-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--kv-gold); }
    .foot { display: flex; justify-content: flex-end; align-items: center; }
    .rate { display: flex; align-items: center; gap: var(--kv-space-2); }
    .drawer-foot { display: flex; justify-content: flex-end; gap: var(--kv-space-2); }
  `,
})
export class ResidentRequests {
  private readonly store = inject(DemoStore);
  private readonly auth = inject(AuthService);
  private readonly msg = inject(NzMessageService);

  protected readonly requestStatus = REQUEST_STATUS;
  protected readonly categories = REQUEST_CATEGORIES;
  protected readonly drawerOpen = signal(false);

  protected draft: { title: string; description: string; category: RequestCategory } = {
    title: '',
    description: '',
    category: 'Điện',
  };

  protected readonly apt = computed(() => this.auth.currentUser()?.apartment || 'A-05.03');
  protected readonly myRequests = computed(() => {
    const mine = this.store.requests().filter((r) => r.apartment === this.apt());
    return mine.length ? mine : this.store.requests().slice(0, 3);
  });

  protected submit() {
    if (!this.draft.title.trim() || !this.draft.description.trim()) {
      this.msg.warning('Vui lòng nhập tiêu đề và mô tả.');
      return;
    }
    const now = new Date();
    this.store.addMaintenanceRequest({
      code: `PA-${String(Math.floor(200 + Math.random() * 799))}`,
      title: this.draft.title.trim(),
      description: this.draft.description.trim(),
      apartment: this.apt(),
      reporter: this.auth.currentUser()?.fullName || 'Nguyễn Văn Minh',
      category: this.draft.category,
      priority: 'normal',
      status: 'newly',
      createdAt: now,
      history: [{ status: 'newly', at: now, note: 'Cư dân gửi yêu cầu' }],
    });
    this.msg.success('Đã gửi phản ánh tới Ban quản lý.');
    this.draft = { title: '', description: '', category: 'Điện' };
    this.drawerOpen.set(false);
  }

  protected cancel(r: MaintenanceRequest) {
    this.store.updateRequest(r.code, { status: 'cancelled' }, 'Cư dân hủy yêu cầu');
    this.msg.info(`Đã hủy phản ánh ${r.code}.`);
  }

  protected rate(r: MaintenanceRequest, rating: number) {
    this.store.updateRequest(r.code, { rating });
    this.msg.success('Cảm ơn bạn đã đánh giá chất lượng xử lý!');
  }
}
