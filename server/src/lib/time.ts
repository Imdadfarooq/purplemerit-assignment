/** Asia/Kolkata has no DST, so a fixed offset is exact and avoids pulling in a tz library. */
export const IST_OFFSET_MIN = 330;

/** Returns the Date for `HH:mm` IST on the IST calendar day `dayOffset` days from `base`. */
export function istAt(dayOffset: number, hhmm: string, base = new Date()): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const istNow = new Date(base.getTime() + IST_OFFSET_MIN * 60_000);
  const utc = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + dayOffset, h, m);
  return new Date(utc - IST_OFFSET_MIN * 60_000);
}

/** YYYY-MM-DD of `date` in IST. */
export function istDateKey(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

export const addMinutes = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);
export const addHours = (d: Date, h: number) => addMinutes(d, h * 60);
export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
