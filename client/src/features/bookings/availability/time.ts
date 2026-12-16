import type { TimeBlock, Weekly, Weekday } from '@/lib/types';

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Every 30 minutes, 00:00 → 23:30. */
export const SLOTS = Array.from({ length: 48 }, (_, i) => fromMin(i * 30));

export const sortBlocks = (blocks: TimeBlock[]) => [...blocks].sort((a, b) => toMin(a.start) - toMin(b.start));

/** A start time is "in use" if it falls inside (or on the end of) another block. */
export const startInUse = (t: string, blocks: TimeBlock[]) => blocks.some((b) => toMin(t) >= toMin(b.start) && toMin(t) <= toMin(b.end));

/** An end time is valid if it's after start and the new range doesn't swallow another block. */
export const endAllowed = (start: string, end: string, blocks: TimeBlock[]) =>
  toMin(end) > toMin(start) && !blocks.some((b) => toMin(start) < toMin(b.end) && toMin(end) > toMin(b.start));

/** Default for "+": an hour after the last block, two hours long (matches the design's 7–9 PM after 3–6 PM). */
export function suggestBlock(blocks: TimeBlock[]): TimeBlock {
  const last = sortBlocks(blocks).at(-1);
  let start = last ? toMin(last.end) + 60 : 10 * 60;
  if (start > 22 * 60) start = Math.max(0, 22 * 60);
  const end = Math.min(start + 120, 23 * 60 + 30);
  return { start: fromMin(start), end: fromMin(end) };
}

export const sameBlocks = (a: TimeBlock[], b: TimeBlock[]) => JSON.stringify(sortBlocks(a)) === JSON.stringify(sortBlocks(b));

export const cloneWeekly = (w: Weekly): Weekly => JSON.parse(JSON.stringify(w));

export const SHORT: Record<Weekday, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

/** "Mon, Wed, Thu and Fri" */
export const humanList = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
