import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Tiêu đề trang serif + vạch gold 24×2px; nút hành động chiếu vào bên phải qua <ng-content>. */
@Component({
  selector: 'kv-page-header',
  template: `
    <div class="text">
      <h1>{{ title() }}</h1>
      @if (subtitle()) {
        <p>{{ subtitle() }}</p>
      }
    </div>
    <div class="actions"><ng-content /></div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    @use 'mixins' as *;
    :host {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--kv-space-4);
      flex-wrap: wrap;
      margin-bottom: var(--kv-space-6);
    }
    h1 {
      @include kv-page-title;
    }
    p {
      margin: var(--kv-space-3) 0 0;
      color: var(--kv-text-secondary);
    }
    .actions {
      display: flex;
      gap: var(--kv-space-2);
      align-items: center;
      flex-wrap: wrap;
    }
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
