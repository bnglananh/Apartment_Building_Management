import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { FormsModule } from '@angular/forms';

import { AppStore } from '../../../core/api/app-store';
import { MeterReading } from '../../../core/api/models';
import { Icon } from '../../../shared/components/icon';
import { PageHeader } from '../../../shared/components/page-header';
import { StatusTag } from '../../../shared/components/status-tag';
import { KvDatePipe, NumPipe } from '../../../shared/pipes/format.pipes';

type Field = 'electricCur' | 'waterCur';

interface RowCheck {
  level: 'ok' | 'warn' | 'error' | 'empty';
  message?: string;
}

/** Ngưỡng tiêu thụ bất thường (cảnh báo, vẫn cho lưu). */
const LIMIT = { electricCur: 600, waterCur: 30 };

/**
 * Nhập chỉ số điện nước theo kỳ: bảng nhập nhanh, Enter/↓ xuống căn tiếp theo cùng cột, Shift+Enter/↑ lên,
 * ←/→ đổi giữa điện và nước. Chỉ số mới nhỏ hơn chỉ số cũ báo lỗi; tiêu thụ quá cao báo cảnh báo.
 */
@Component({
  selector: 'kv-meter-readings',
  imports: [FormsModule, NzModalModule, NzTableModule, NzButtonModule, NzRadioModule, NzSwitchModule, NzTooltipModule, PageHeader, StatusTag, Icon, NumPipe, KvDatePipe],
  templateUrl: './meter-readings.html',
  styleUrl: './meter-readings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kv-page' },
})
export class MeterReadings {
  private readonly store = inject(AppStore);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly tableEl = viewChild.required<ElementRef<HTMLElement>>('grid');

  protected readonly period = this.store.currentPeriod;
  protected readonly rows = signal<MeterReading[]>(structuredClone(this.store.readings()));
  protected readonly floor = signal<number | 'all'>('all');
  protected readonly pendingOnly = signal(false);
  protected readonly dirty = signal(false);

  constructor() {
    effect(() => {
      const incoming = this.store.readings();
      if (!this.dirty() && incoming.length) {
        this.rows.set(structuredClone(incoming));
      }
    });
  }
  protected readonly floors = computed(() =>
    [...new Set(this.rows().map((r) => parseFloor(r.apartment)))].sort((a, b) => a - b),
  );

  protected readonly visible = computed(() =>
    this.rows().filter(
      (r) =>
        (this.floor() === 'all' || parseFloor(r.apartment) === this.floor()) &&
        (!this.pendingOnly() || r.electricCur === null || r.waterCur === null),
    ),
  );

  protected readonly done = computed(() => this.rows().filter((r) => r.electricCur !== null && r.waterCur !== null).length);
  protected readonly progress = computed(() => (this.rows().length ? (this.done() / this.rows().length) * 100 : 0));
  protected readonly totals = computed(() =>
    this.rows().reduce(
      (s, r) => ({
        kwh: s.kwh + (r.electricCur !== null ? Math.max(0, r.electricCur - r.electricPrev) : 0),
        m3: s.m3 + (r.waterCur !== null ? Math.max(0, r.waterCur - r.waterPrev) : 0),
      }),
      { kwh: 0, m3: 0 },
    ),
  );
  protected readonly problems = computed(() => this.rows().filter((r) => this.check(r).level === 'error').length);

  protected usage(r: MeterReading, f: Field): number | null {
    const cur = r[f];
    const prev = f === 'electricCur' ? r.electricPrev : r.waterPrev;
    return cur === null ? null : cur - prev;
  }

  protected cellLevel(r: MeterReading, f: Field): 'ok' | 'warn' | 'error' | 'empty' {
    const u = this.usage(r, f);
    if (u === null) return 'empty';
    if (u < 0) return 'error';
    if (u > LIMIT[f]) return 'warn';
    return 'ok';
  }

  protected check(r: MeterReading): RowCheck {
    const e = this.cellLevel(r, 'electricCur');
    const w = this.cellLevel(r, 'waterCur');
    if (e === 'error' || w === 'error') return { level: 'error', message: 'Chỉ số mới nhỏ hơn chỉ số cũ' };
    if (e === 'empty' || w === 'empty') return { level: 'empty' };
    if (e === 'warn') return { level: 'warn', message: `Điện tiêu thụ trên ${LIMIT.electricCur} kWh` };
    if (w === 'warn') return { level: 'warn', message: `Nước tiêu thụ trên ${LIMIT.waterCur} m³` };
    return { level: 'ok' };
  }

  protected setValue(code: string, f: Field, raw: string) {
    const digits = raw.replace(/\D/g, '');
    const value = digits === '' ? null : Number(digits);
    this.rows.update((list) => list.map((r) => (r.apartment === code ? { ...r, [f]: value } : r)));
    this.dirty.set(true);
  }

  /** Điều hướng bàn phím trong lưới ô nhập. */
  protected onKey(ev: KeyboardEvent, rowIndex: number, f: Field) {
    const col = f === 'electricCur' ? 0 : 1;
    let target: [number, number] | null = null;
    if (ev.key === 'Enter' || ev.key === 'ArrowDown') target = [rowIndex + (ev.shiftKey && ev.key === 'Enter' ? -1 : 1), col];
    if (ev.key === 'ArrowUp') target = [rowIndex - 1, col];
    const input = ev.target as HTMLInputElement;
    const atEnd = input.selectionStart === input.value.length;
    const atStart = input.selectionEnd === 0;
    if (ev.key === 'ArrowRight' && col === 0 && atEnd) target = [rowIndex, 1];
    if (ev.key === 'ArrowLeft' && col === 1 && atStart) target = [rowIndex, 0];
    if (!target) return;
    ev.preventDefault();
    const el = this.tableEl().nativeElement.querySelector<HTMLInputElement>(
      `input[data-r="${target[0]}"][data-c="${target[1]}"]`,
    );
    if (el) {
      el.focus();
      el.select();
    }
  }

  protected save() {
    this.store.saveReadings(this.rows());
    this.dirty.set(false);
    this.message.success(`Đã lưu chỉ số của ${this.done()} căn.`);
  }

  protected close() {
    const missing = this.rows().length - this.done();
    if (this.problems() > 0) {
      this.message.error(`Còn ${this.problems()} căn có chỉ số mới nhỏ hơn chỉ số cũ. Vui lòng kiểm tra lại.`);
      return;
    }
    this.modal.confirm({
      nzTitle: 'Chốt chỉ số và tạo hóa đơn?',
      nzContent: missing
        ? `Còn ${missing} căn chưa nhập đủ chỉ số. Các căn này sẽ chưa có hóa đơn điện nước kỳ này.`
        : `Hóa đơn ${this.rows().length} căn sẽ được tạo và gửi thông báo đến cư dân.`,
      nzOkText: 'Chốt kỳ',
      nzCancelText: 'Xem lại',
      nzOnOk: async () => {
        this.save();
        try {
          const res = await this.store.generateInvoices(this.period);
          this.message.success(`Đã chốt kỳ: tạo ${res.created} hóa đơn mới (bỏ qua ${res.skipped} căn đã có).`);
        } catch {
          this.message.error('Đã lưu chỉ số nhưng tạo hóa đơn kỳ gặp lỗi.');
        }
      },
    });
  }
}

function parseFloor(code: string): number {
  const clean = code.includes('-') ? code.split('-')[1] : code;
  return Number(clean.split('.')[0]) || 1;
}
