import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Icon, IconName } from './icon';

/** Trạng thái rỗng: icon nét mảnh màu placeholder 48px, một câu mô tả, nút hành động chiếu qua <ng-content>. */
@Component({
  selector: 'kv-empty',
  imports: [Icon],
  template: `
    <kv-icon [name]="icon()" [size]="48" [stroke]="1.25" />
    <p>{{ message() }}</p>
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--kv-space-4);
      padding: var(--kv-space-12) var(--kv-space-6);
      text-align: center;
      color: var(--kv-placeholder);
    }
    p {
      margin: 0;
      max-width: 360px;
      color: var(--kv-text-secondary);
    }
  `,
})
export class EmptyState {
  readonly message = input.required<string>();
  readonly icon = input<IconName>('empty');
}
