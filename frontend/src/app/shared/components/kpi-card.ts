import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';

import { Fmt } from '../../core/format';

type KpiFormat = 'num' | 'vnd' | 'compact' | 'percent';

/**
 * Card KPI: nhãn overline, số lớn serif đếm tăng từ 0 trong 600ms, dòng so sánh kỳ trước (▲ sage / ▼ đỏ gạch),
 * sparkline mảnh màu gold bên phải.
 */
@Component({
  selector: 'kv-kpi',
  template: `
    <span class="kv-overline label">{{ label() }}</span>
    <span class="value">{{ display() }}</span>
    @if (spark().length > 1) {
      <svg class="spark" viewBox="0 0 96 40" preserveAspectRatio="none" aria-hidden="true">
        <polyline [attr.points]="sparkPoints()" pathLength="1" />
      </svg>
    }
    @if (delta() !== undefined) {
      <span class="delta" [class.up]="good()" [class.down]="!good()">
        {{ delta()! >= 0 ? '▲' : '▼' }} {{ deltaText() }}
        <span class="muted">{{ deltaLabel() }}</span>
      </span>
    } @else if (hint()) {
      <span class="delta muted">{{ hint() }}</span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas: 'label label' 'value spark' 'delta delta';
      align-items: end;
      column-gap: var(--kv-space-3);
      row-gap: 6px;
      background: var(--kv-white);
      border: var(--kv-border);
      border-radius: var(--kv-radius-card);
      box-shadow: var(--kv-shadow-1);
      padding: 20px var(--kv-space-6);
      min-width: 0;
    }
    .label { grid-area: label; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .delta { grid-area: delta; }
    .value {
      grid-area: value;
      font: 600 30px/38px var(--kv-font-display);
      font-variant-numeric: tabular-nums lining-nums;
      white-space: nowrap;
    }
    .delta {
      font: 500 12px/18px var(--kv-font-body);
      font-variant-numeric: tabular-nums;
    }
    .up { color: var(--kv-success); }
    .down { color: var(--kv-error); }
    .muted { color: var(--kv-text-secondary); font-weight: 400; }
    .spark {
      grid-area: spark;
      width: 88px;
      height: 32px;
      margin-bottom: 6px;
      flex-shrink: 0;
      overflow: visible;
    }
    polyline {
      fill: none;
      stroke: var(--kv-gold);
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      animation: draw 500ms var(--kv-ease) 150ms forwards;
    }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) {
      polyline { animation: none; stroke-dashoffset: 0; }
    }
  `,
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly format = input<KpiFormat>('num');
  readonly delta = input<number>(); // phần trăm so với kỳ trước
  readonly deltaLabel = input('so với kỳ trước');
  /** Với chỉ số "càng thấp càng tốt" (công nợ, phản ánh tồn) đặt true để ▼ là tốt. */
  readonly lowerIsBetter = input(false);
  readonly hint = input<string>();
  readonly spark = input<number[]>([]);

  private readonly shown = signal(0);

  protected readonly display = computed(() => {
    const v = this.shown();
    switch (this.format()) {
      case 'vnd':
        return Fmt.vnd(v);
      case 'compact':
        return Fmt.compact(v);
      case 'percent':
        return `${v.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
      default:
        return Fmt.num(Math.round(v));
    }
  });

  protected readonly good = computed(() => (this.delta() ?? 0) >= 0 !== this.lowerIsBetter());
  protected readonly deltaText = computed(
    () => `${Math.abs(this.delta() ?? 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`,
  );

  protected readonly sparkPoints = computed(() => {
    const s = this.spark();
    const min = Math.min(...s);
    const max = Math.max(...s);
    const span = max - min || 1;
    return s.map((v, i) => `${(i / (s.length - 1)) * 96},${36 - ((v - min) / span) * 32}`).join(' ');
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const target = this.value();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        this.shown.set(target);
        return;
      }
      const start = performance.now();
      let raf = 0;
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 600);
        const eased = 1 - Math.pow(1 - p, 3);
        this.shown.set(this.format() === 'percent' ? target * eased : Math.round(target * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      destroyRef.onDestroy(() => cancelAnimationFrame(raf));
    });
  }
}
