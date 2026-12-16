/** Formatting helpers. All times are shown in the creator's timezone (Asia/Kolkata by default). */
export const DEFAULT_TZ = 'Asia/Kolkata';

const fmt = (opts: Intl.DateTimeFormatOptions, tz = DEFAULT_TZ) => new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts });

export const formatINR = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

/** "4:00 PM" */
export const timeLabel = (d: Date | string, tz?: string) => fmt({ hour: 'numeric', minute: '2-digit' }, tz).format(new Date(d));

/** "4:00 – 4:30 PM" (drops the first meridiem when both match, like the design). */
export function timeRange(start: Date | string, minutes: number, tz?: string) {
  const s = new Date(start);
  const e = new Date(s.getTime() + minutes * 60_000);
  const a = timeLabel(s, tz);
  const b = timeLabel(e, tz);
  const [at, am] = a.split(' ');
  const [, bm] = b.split(' ');
  return am === bm ? `${at} – ${b}` : `${a} – ${b}`;
}

/** "Thu, Oct 8" */
export const dayLabel = (d: Date | string, tz?: string) => fmt({ weekday: 'short', month: 'short', day: 'numeric' }, tz).format(new Date(d));

export const dateKey = (d: Date | string, tz?: string) => fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }, tz).format(new Date(d)).replace(/(\d+)\/(\d+)\/(\d+)/, '$3-$1-$2');

export function isToday(d: Date | string, tz?: string) {
  return dateKey(d, tz) === dateKey(new Date(), tz);
}

/** Short weekday in caps ("WED") or "TODAY". */
export const dayBadge = (d: Date | string, tz?: string) =>
  isToday(d, tz) ? 'TODAY' : fmt({ weekday: 'short' }, tz).format(new Date(d)).toUpperCase();
export const dayOfMonth = (d: Date | string, tz?: string) => fmt({ day: 'numeric' }, tz).format(new Date(d));

/** "2h 15m", "8 min", "22h" */
export function durationLabel(ms: number, style: 'hm' | 'short' = 'hm') {
  const totalMin = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (style === 'short') return h >= 1 ? `${h}h` : `${m} min`;
  if (h === 0) return `${m} min`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** "10:00" → "10:00 AM"; used for weekly-hours blocks. */
export function hhmmLabel(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 || 12;
  return `${hr}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** "10:00 AM – 1:00 PM", or "3:00 – 6:00 PM" when both sides share AM/PM. */
export function blockLabel(start: string, end: string) {
  const a = hhmmLabel(start);
  const b = hhmmLabel(end);
  return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} – ${b}` : `${a} – ${b}`;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

export const firstName = (name: string) => name.split(' ')[0] ?? name;
