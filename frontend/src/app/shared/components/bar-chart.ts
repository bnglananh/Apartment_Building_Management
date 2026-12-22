import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

import { Fmt } from '../../core/format';

export interface BarSeries {
  name: string;
  values: number[];
}

/**
 * Biểu đồ cột nhóm vẽ bằng SVG: màu đặc theo bảng chart (gold, walnut, sage...), không gradient.
 * Cột mọc lên 500ms khi xuất hiện; hover hiện giá trị từng nhóm.
 */
@Component({
  selector: 'kv-bar-chart',
  template: `
    <div class="legend">
      @for (s of series(); track s.name; let i = $index) {
        <span><i [style.background]="color(i)"></i>{{ s.name }}</span>
      }
    </div>
    <div class="plot" (mouseleave)="hover.set(-1)">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" preserveAspectRatio="none" role="img" [attr.aria-label]="ariaLabel()">
        @for (t of ticks(); track t.value) {
          <line class="grid" x1="0" [attr.x2]="W" [attr.y1]="t.y" [attr.y2]="t.y" />
        }
        @for (g of groups(); track $index; let gi = $index) {
          <rect
            class="hit"
            [attr.x]="g.x - groupGap / 2"
            y="0"
            [attr.width]="groupWidth() + groupGap"
            [attr.height]="H"
            [class.active]="hover() === gi"
            (mouseenter)="hover.set(gi)"
          />
          @for (b of g.bars; track $index; let si = $index) {
            <rect
              class="bar"
              [attr.x]="b.x"
              [attr.y]="b.y"
              [attr.width]="barWidth()"
              [attr.height]="b.h"
              [attr.fill]="color(si)"
              [style.animation-delay.ms]="gi * 30"
            />
          }
        }
      </svg>
      <div class="axis-y">
        @for (t of ticks(); track t.value) {
          <span [style.top.%]="(t.y / H) * 100">{{ fmtAxis(t.value) }}</span>
        }
      </div>
      @if (hover() >= 0) {
        <div class="tip" [style.left.%]="tipLeft()">
          <strong>{{ labels()[hover()] }}</strong>
          @for (s of series(); track s.name; let i = $index) {
            <span><i [style.background]="color(i)"></i>{{ s.name }}: {{ fmtValue(s.values[hover()]) }}</span>
          }
        </div>
      }
    </div>
    <div class="axis-x">
      @for (l of labels(); track $index) {
        <span [class.active]="hover() === $index">{{ l }}</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: flex; flex-direction: column; }
    .legend {
      display: flex;
      gap: var(--kv-space-4);
      font: 500 12px/18px var(--kv-font-body);
      color: var(--kv-text-secondary);
      margin-bottom: var(--kv-space-3);
      span { display: inline-flex; align-items: center; gap: 6px; }
    }
    i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
    .plot { position: relative; flex: 1; min-height: 240px; }
    svg { position: absolute; top: 0; left: 56px; width: calc(100% - 56px); height: 100%; overflow: visible; }
    .grid { stroke: var(--kv-sand-soft); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .hit { fill: transparent; }
    .hit.active { fill: var(--kv-linen); }
    .bar {
      transform-box: fill-box;
      transform-origin: bottom;
      animation: grow 500ms var(--kv-ease) both;
    }
    @keyframes grow { from { transform: scaleY(0); } }
    @media (prefers-reduced-motion: reduce) { .bar { animation: none; } }
    .axis-y {
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 48px;
      span {
        position: absolute;
        right: 0;
        transform: translateY(-50%);
        font: 500 11px/1 var(--kv-font-body);
        color: var(--kv-text-secondary);
        font-variant-numeric: tabular-nums;
      }
    }
    .axis-x {
      display: flex;
      padding-left: 56px;
      margin-top: var(--kv-space-2);
      span {
        flex: 1;
        text-align: center;
        font: 500 11px/16px var(--kv-font-body);
        color: var(--kv-text-secondary);
        &.active { color: var(--kv-espresso); }
      }
    }
    .tip {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      background: var(--kv-espresso);
      color: var(--kv-ivory);
      border-radius: var(--kv-radius-control);
      box-shadow: var(--kv-shadow-2);
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      font: 400 12px/18px var(--kv-font-body);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
      z-index: 1;
      animation: kv-fade var(--kv-dur-base) var(--kv-ease);
      span { display: inline-flex; align-items: center; gap: 6px; color: var(--kv-sidebar-text); }
    }
  `,
})
export class BarChart {
  readonly labels = input.required<string[]>();
  readonly series = input.required<BarSeries[]>();
  readonly valueFormat = input<'vnd' | 'num'>('vnd');
  readonly ariaLabel = input('Biểu đồ cột');

  protected readonly W = 720;
  protected readonly H = 240;
  protected readonly groupGap = 18;
  protected readonly hover = signal(-1);

  private readonly palette = ['var(--kv-chart-1)', 'var(--kv-chart-2)', 'var(--kv-chart-3)', 'var(--kv-chart-4)'];
  protected color = (i: number) => this.palette[i % this.palette.length];

  private readonly max = computed(() => {
    const raw = Math.max(1, ...this.series().flatMap((s) => s.values));
    // Làm tròn lên mốc "đẹp" gần nhất để trục không thừa quá nhiều
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * mag >= raw)!;
    return step * mag;
  });

  protected readonly ticks = computed(() =>
    [0, 0.25, 0.5, 0.75, 1].map((f) => ({ value: this.max() * f, y: this.H - this.H * f })),
  );

  protected readonly groupWidth = computed(() => this.W / this.labels().length - this.groupGap);
  protected readonly barWidth = computed(() => (this.groupWidth() - 4 * (this.series().length - 1)) / this.series().length);

  protected readonly groups = computed(() => {
    const n = this.labels().length;
    const slot = this.W / n;
    return this.labels().map((_, gi) => {
      const x = gi * slot + this.groupGap / 2;
      return {
        x,
        bars: this.series().map((s, si) => {
          const h = (s.values[gi] / this.max()) * this.H;
          return { x: x + si * (this.barWidth() + 4), y: this.H - h, h };
        }),
      };
    });
  });

  protected readonly tipLeft = computed(() => {
    const n = this.labels().length;
    return Math.min(85, Math.max(15, ((this.hover() + 0.5) / n) * 100));
  });

  protected fmtAxis = (v: number) => (this.valueFormat() === 'vnd' ? Fmt.compact(v) : Fmt.num(v));
  protected fmtValue = (v: number) => (this.valueFormat() === 'vnd' ? Fmt.vnd(v) : Fmt.num(v));
}
