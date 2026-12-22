import { Pipe, PipeTransform } from '@angular/core';

import { Fmt } from '../../core/format';

/** 1.250.000 ₫ */
@Pipe({ name: 'vnd' })
export class VndPipe implements PipeTransform {
  transform(v: number | null | undefined): string {
    return v == null ? '—' : Fmt.vnd(v);
  }
}

/** 02/12/2026 · với 'time': 14:30 · 'dateTime': 14:30 · 02/12/2026 · 'period': Tháng 12/2026 · 'relative'. */
@Pipe({ name: 'kvDate' })
export class KvDatePipe implements PipeTransform {
  transform(d: Date | null | undefined, kind: 'date' | 'time' | 'dateTime' | 'period' | 'relative' = 'date'): string {
    if (!d) return '—';
    return Fmt[kind](d);
  }
}

/** Số có dấu chấm ngăn cách: 12.480 */
@Pipe({ name: 'num' })
export class NumPipe implements PipeTransform {
  transform(v: number | null | undefined): string {
    return v == null ? '—' : Fmt.num(v);
  }
}

export { KvDatePipe as DatePipeKv };

/** 14:30 · 02/12/2026 */
@Pipe({ name: 'kvDateTime' })
export class DateTimePipeKv implements PipeTransform {
  transform(d: Date | null | undefined): string {
    return d ? Fmt.dateTime(d) : '—';
  }
}

/** Tháng 12/2026 */
@Pipe({ name: 'kvPeriod' })
export class PeriodPipe implements PipeTransform {
  transform(d: Date | null | undefined): string {
    return d ? Fmt.period(d) : '—';
  }
}
