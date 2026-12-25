/* The feasts that come back every year (or week): when the next one is. Days are yyyy-mm-dd. */

export type When =
  | { month: number; day: number }
  /** The nth (1 = first) of a weekday (0 = Sunday) in a month. */
  | { month: number; weekday: number; nth: number }
  /** Days from Easter Sunday. */
  | { easter: number }
  /** Every week. */
  | { weekday: number };

const DAY_MS = 86_400_000;
const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const utc = (y: number, month: number, d: number): number => Date.UTC(y, month - 1, d);

/** Easter Sunday (Gregorian calendar, the Meeus method). */
export function easter(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return iso(utc(year, Math.floor(n / 31), (n % 31) + 1));
}

function inYear(when: Exclude<When, { weekday: number; nth?: undefined }>, year: number): string {
  if ('easter' in when) return iso(Date.parse(easter(year)) + when.easter * DAY_MS);
  if ('nth' in when) {
    const first = new Date(utc(year, when.month, 1)).getUTCDay();
    return iso(utc(year, when.month, 1 + ((when.weekday - first + 7) % 7) + (when.nth - 1) * 7));
  }
  return iso(utc(year, when.month, when.day));
}

/** The first time it falls on `today` or later. */
export function next(when: When, today: string): string {
  if ('weekday' in when && !('nth' in when)) {
    const now = Date.parse(today);
    return iso(now + ((when.weekday - new Date(now).getUTCDay() + 7) % 7) * DAY_MS);
  }
  const year = Number(today.slice(0, 4));
  const w = when as Exclude<When, { weekday: number; nth?: undefined }>;
  const now = inYear(w, year);
  return now >= today ? now : inYear(w, year + 1);
}

export const daysTo = (day: string, today: string): number => Math.round((Date.parse(day) - Date.parse(today)) / DAY_MS);

export type Moment = 'morning' | 'noon' | 'afternoon' | 'night';

/**
 * The day, the hour and the part of the day at a fixed distance from UTC, wherever the visitor is. In the small hours
 * the city sleeps (`asleep`), and the part of the day to plan for is the morning.
 */
export function cityNow(ms: number, utcOffset: number): { today: string; time: string; moment: Moment; asleep: boolean } {
  const there = new Date(ms + utcOffset * 3_600_000);
  const h = there.getUTCHours();
  return {
    today: iso(there.getTime()),
    time: there.toISOString().slice(11, 16),
    asleep: h < 5,
    moment: h < 12 ? 'morning' : h >= 12 && h < 15 ? 'noon' : h >= 15 && h < 19 ? 'afternoon' : 'night',
  };
}
