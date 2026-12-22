import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';

import { DemoStore } from '../../../core/api/demo-store';
import { PageHeader } from '../../../shared/components/page-header';
import { DateTimePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-notifications',
  imports: [NzButtonModule, PageHeader, DateTimePipeKv],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Thông báo cá nhân" subtitle="Cập nhật hóa đơn, tiến độ phản ánh, phê duyệt xe và kết quả kê khai">
        <button nz-button (click)="store.markAllRead()">Đánh dấu tất cả đã đọc</button>
      </kv-page-header>

      <div class="kv-card list">
        @for (n of store.notifications(); track n.id) {
          <div class="item" [class.unread]="!n.read">
            <span class="dot" [class.on]="!n.read"></span>
            <div class="content">
              <div class="head">
                <strong>{{ n.title }}</strong>
                <span class="kv-caption kv-num">{{ n.at | kvDateTime }}</span>
              </div>
              <p class="kv-secondary">{{ n.body }}</p>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .list { padding: 0; overflow: hidden; }
    .item {
      display: flex;
      gap: var(--kv-space-3);
      padding: var(--kv-space-4) var(--kv-space-6);
      border-bottom: 1px solid var(--kv-sand-soft);
      &:last-child { border-bottom: 0; }
      &.unread { background: var(--kv-linen-hover); }
    }
    .dot {
      width: 8px;
      height: 8px;
      margin-top: 7px;
      border-radius: 50%;
      background: transparent;
      flex-shrink: 0;
      &.on { background: var(--kv-gold); }
    }
    .content { flex: 1; p { margin: 4px 0 0; } }
    .head { display: flex; justify-content: space-between; gap: var(--kv-space-3); }
  `,
})
export class ResidentNotifications {
  protected readonly store = inject(DemoStore);
}
