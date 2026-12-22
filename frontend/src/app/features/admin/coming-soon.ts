import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';

import { findMenuItem } from '../../layout/admin-layout/admin-menu';
import { EmptyState } from '../../shared/components/empty-state';
import { PageHeader } from '../../shared/components/page-header';

/** Trang tạm cho các mục menu chưa thiết kế. `menu` lấy từ route data qua withComponentInputBinding. */
@Component({
  selector: 'kv-coming-soon',
  imports: [PageHeader, EmptyState, NzButtonModule, RouterLink],
  template: `
    <kv-page-header [title]="item()?.label ?? 'Đang thiết kế'" />
    <div class="kv-card">
      <kv-empty [icon]="item()?.icon ?? 'empty'" [message]="message()">
        <a nz-button routerLink="/admin/dashboard">Về trang tổng quan</a>
      </kv-empty>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page', style: 'display:block' },
})
export class ComingSoon {
  readonly menu = input<string>('');
  protected readonly item = computed(() => findMenuItem(this.menu())?.item);
  protected readonly message = computed(
    () => `Màn hình ${this.item()?.label.toLowerCase() ?? ''} đang được thiết kế theo cùng ngôn ngữ giao diện với các màn đã có.`,
  );
}
