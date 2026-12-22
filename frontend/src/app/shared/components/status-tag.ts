import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { StatusMeta, StatusTone } from '../../core/api/models';

/** Tag trạng thái: nền nhạt, chữ đậm, chấm 6px phía trước, bo 6 — giống StatusChip bên app. */
@Component({
  selector: 'kv-status',
  template: `<span class="dot"></span>{{ label() ?? meta()?.label }}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tone]': 'tone() ?? meta()?.tone ?? "neutral"' },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 8px;
      border-radius: var(--kv-radius-control);
      font: 600 12px/20px var(--kv-font-body);
      letter-spacing: 0.02em;
      white-space: nowrap;
      color: var(--fg);
      background: var(--bg);
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    :host([data-tone='success']) { --fg: var(--kv-success); --bg: var(--kv-success-bg); }
    :host([data-tone='warning']) { --fg: var(--kv-warning); --bg: var(--kv-warning-bg); }
    :host([data-tone='error']) { --fg: var(--kv-error); --bg: var(--kv-error-bg); }
    :host([data-tone='info']) { --fg: var(--kv-info); --bg: var(--kv-info-bg); }
    :host([data-tone='neutral']) { --fg: var(--kv-neutral); --bg: var(--kv-neutral-bg); }
  `,
})
export class StatusTag {
  readonly meta = input<StatusMeta>();
  readonly label = input<string>();
  readonly tone = input<StatusTone>();
}
