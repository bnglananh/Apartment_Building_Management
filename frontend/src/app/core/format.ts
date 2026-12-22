/** Định dạng dữ liệu thống nhất với app Flutter: 1.250.000 ₫ · 02/12/2026 · 14:30 · Tháng 12/2026. */
const vndFormat = new Intl.NumberFormat('vi-VN');
const pad = (n: number) => String(n).padStart(2, '0');

export const Fmt = {
  vnd: (amount: number) => `${vndFormat.format(Math.round(amount))} ₫`,
  /** Số có dấu chấm ngăn cách, không kèm đơn vị. */
  num: (n: number) => vndFormat.format(n),
  /** Rút gọn cho trục biểu đồ: 1,2 tỷ · 845 tr. */
  compact: (amount: number) => {
    if (amount >= 1e9) return `${(amount / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
    if (amount >= 1e6) return `${Math.round(amount / 1e6).toLocaleString('vi-VN')} tr`;
    return vndFormat.format(amount);
  },
  date: (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
  time: (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  dateTime: (d: Date) => `${Fmt.time(d)} · ${Fmt.date(d)}`,
  period: (d: Date) => `Tháng ${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
  shortPeriod: (d: Date) => `T${d.getMonth() + 1}`,
  relative: (at: Date, now = new Date()) => {
    const m = Math.floor((now.getTime() - at.getTime()) / 60000);
    if (m < 1) return 'Vừa xong';
    if (m < 60) return `${m} phút trước`;
    if (m < 1440) return `${Math.floor(m / 60)} giờ trước`;
    if (m < 10080) return `${Math.floor(m / 1440)} ngày trước`;
    return Fmt.date(at);
  },
  initials: (name: string) => {
    const p = name.trim().split(/\s+/);
    return p.length < 2 ? p[0][0] : `${p[p.length - 2][0]}${p[p.length - 1][0]}`;
  },
};

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
