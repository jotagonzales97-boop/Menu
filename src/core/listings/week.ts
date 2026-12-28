/* The days of a stay: which they are, what is closed on them and what they cost. */
import type { Stop } from './route';

export interface Visit extends Stop {
  /** Days of the week it does not open (0 = Sunday). */
  closed: readonly number[];
  /** What it costs at least, in bolivianos; 0 = free or not known. */
  from: number;
  /** A place to eat. */
  meal: boolean;
}

const DAY_MS = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v));

/** The days of a stay, one after another. */
export const stay = (from: string, count: number): string[] => Array.from({ length: count }, (_, i) => new Date(Date.parse(from) + i * DAY_MS).toISOString().slice(0, 10));

/** From the day one arrives to the day one leaves, both counted; `usual` days when there is no leaving date that holds. */
export function span(from: string, to: string, usual: number, max: number): string[] {
  const count = isDay(to) && to >= from ? Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1 : usual;
  return stay(from, Math.min(count, max));
}

/** The month of a day as a calendar page, Monday first: blanks, then each date. */
export function monthCells(day: string): string[] {
  const first = `${day.slice(0, 7)}-01`;
  const blanks = (weekday(first) + 6) % 7;
  return [...Array<string>(blanks).fill(''), ...stay(first, 31).filter((d) => d.startsWith(first.slice(0, 7)))];
}

/** The first day of the month before or after. */
export function shiftMonth(day: string, by: number): string {
  const d = new Date(Date.parse(`${day.slice(0, 7)}-01`));
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 10);
}

export const weekday = (day: string): number => new Date(Date.parse(day)).getUTCDay();

export const shut = (stop: Pick<Visit, 'closed'>, day: string): boolean => !!day && stop.closed.includes(weekday(day));

/** What the known prices add up to, for one person. */
export const cost = (stops: readonly Pick<Visit, 'from'>[]): number => stops.reduce((sum, s) => sum + s.from, 0);
