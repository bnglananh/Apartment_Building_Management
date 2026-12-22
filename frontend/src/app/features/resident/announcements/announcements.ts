import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { DemoStore } from '../../../core/api/demo-store';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { DateTimePipeKv } from '../../../shared/pipes/format.pipes';

@Component({
  selector: 'kv-resident-announcements',
  imports: [PageHeader, StatusTag, DateTimePipeKv],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kv-page">
      <kv-page-header title="Bảng tin chung cư" subtitle="Thông báo chính thức từ Ban quản lý và Ban quản trị Khuông Việt" />

      <div class="list">
        @for (a of store.announcements(); track a.id; let i = $index) {
          <article class="kv-card kv-stagger" [style.--i]="i">
            <div class="top">
              <div class="tags">
                @if (a.pinned) { <span class="pin">Đã ghim</span> }
                <kv-status [label]="a.author" tone="info" />
              </div>
              <span class="kv-caption kv-num">{{ a.createdAt | kvDateTime }}</span>
            </div>
            <h2 class="kv-h2 title">{{ a.title }}</h2>
            <p class="body">{{ a.content }}</p>
          </article>
        }
      </div>
    </div>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: var(--kv-space-4); }
    .top { display: flex; justify-content: space-between; align-items: center; gap: var(--kv-space-2); margin-bottom: var(--kv-space-2); }
    .tags { display: flex; align-items: center; gap: var(--kv-space-2); }
    .pin {
      padding: 2px 8px;
      border-radius: 4px;
      background: var(--kv-gold-surface);
      color: var(--kv-on-gold);
      border: 1px solid var(--kv-gold-border);
      font-size: 11px;
      font-weight: 700;
    }
    .title { margin-bottom: var(--kv-space-2); }
    .body { margin: 0; color: var(--kv-text-secondary); line-height: 1.65; }
  `,
})
export class ResidentAnnouncements {
  protected readonly store = inject(DemoStore);
}
