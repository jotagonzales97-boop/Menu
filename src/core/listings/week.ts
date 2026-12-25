/* The visitor's week: what goes on which day, what is closed then, what it costs, and the notes in between. */
import type { Moment } from '../events/calendar';
import { HOURS, type Stop } from './route';

export interface Visit extends Stop {
  /** Days of the week it does not open (0 = Sunday). */
  closed: readonly number[];
  /** What it costs at least, in bolivianos; 0 = free or not known. */
  from: number;
  /** A place to eat. */
  meal: boolean;
}

/** Something the visitor wrote down. Without a day it waits with what has none. */
export interface Note {
  id: string;
  text: string;
  day: string;
}

const DAY_MS = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v));

/** The days of a stay, one after another. */
export const stay = (from: string, count: number): string[] => Array.from({ length: count }, (_, i) => new Date(Date.parse(from) + i * DAY_MS).toISOString().slice(0, 10));

export const weekday = (day: string): number => new Date(Date.parse(day)).getUTCDay();

/** The day it is on: its own date, or the one chosen; empty when that day is not in the stay. */
export function dayOf(stop: Stop, chosen: Readonly<Record<string, string>>, days: readonly string[]): string {
  const day = stop.day || chosen[stop.name] || '';
  return days.includes(day) ? day : '';
}

export const shut = (stop: Pick<Visit, 'closed'>, day: string): boolean => !!day && stop.closed.includes(weekday(day));

/** What the known prices add up to, for one person. */
export const cost = (stops: readonly Pick<Visit, 'from'>[]): number => stops.reduce((sum, s) => sum + s.from, 0);

/** Stops that fit in a day without running. */
const FULL = 5;

/**
 * Deals the stops over the stay. The city comes first, in days with enough in them, and each trip gets a day of its own
 * after them (nobody climbs on the day of arrival). Nothing goes to a day it is closed, meals do not pile up at one
 * hour, and what has no room stays without a day.
 */
export function autoWeek(stops: readonly Visit[], days: readonly string[]): { days: Record<string, string>; hours: Record<string, Moment> } {
  const out: { days: Record<string, string>; hours: Record<string, Moment> } = { days: {}, hours: {} };
  const taken = new Set(stops.filter((s) => s.day && s.trip).map((s) => s.day));
  const open = days.filter((d) => !taken.has(d));
  const trips = stops.filter((s) => s.trip && !s.day);
  const city = stops.filter((s) => !s.trip && !s.day);
  const wanted = Math.ceil(city.length / FULL);
  const cityDays = open.slice(0, city.length ? Math.max(1, Math.min(wanted, open.length - trips.length)) : 0);
  const left = open.filter((d) => !cityDays.includes(d));
  trips.forEach((t) => {
    const at = left.findIndex((d) => !shut(t, d));
    if (at >= 0) out.days[t.name] = left.splice(at, 1)[0]!;
  });

  const load = new Map<string, number>();
  const add = (key: string) => load.set(key, (load.get(key) ?? 0) + 1);
  const has = (key: string) => load.get(key) ?? 0;
  // those with fewer hours to choose from go first
  const choices = (s: Visit) => s.moments.length || HOURS.length;
  for (const s of [...city].sort((a, b) => choices(a) - choices(b))) {
    const fits = (list: readonly string[]) => list.filter((d) => !shut(s, d));
    const where = fits(cityDays).length ? fits(cityDays) : fits(left);
    let best: { day: string; hour?: Moment; score: number } | undefined;
    for (const day of where)
      for (const hour of s.moments.length ? HOURS.filter((h) => s.moments.includes(h)) : [undefined]) {
        const score = has(day) + (hour ? has(`${day}${hour}`) * 3 + (s.meal ? has(`${day}${hour}meal`) * 4 : 0) : 0);
        if (!best || score < best.score) best = { day, hour, score };
      }
    if (!best) continue;
    out.days[s.name] = best.day;
    add(best.day);
    if (!best.hour) continue;
    out.hours[s.name] = best.hour;
    add(`${best.day}${best.hour}`);
    if (s.meal) add(`${best.day}${best.hour}meal`);
  }
  return out;
}

function parse(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? 'null');
  } catch {
    return null;
  }
}

/** The days picked, as stored; anything unexpected is left out. */
export function parseDays(raw: string | null): Record<string, string> {
  const all = parse(raw);
  return all && typeof all === 'object' && !Array.isArray(all) ? Object.fromEntries(Object.entries(all).filter((e): e is [string, string] => isDay(e[1]))) : {};
}

export const NOTE_MAX = 120;

export function parseNotes(raw: string | null): Note[] {
  const all = parse(raw);
  if (!Array.isArray(all)) return [];
  return all.flatMap((n: Partial<Note> | null) => (n && typeof n.id === 'string' && typeof n.text === 'string' && n.text.trim() ? [{ id: n.id, text: n.text.slice(0, NOTE_MAX), day: isDay(n.day) ? n.day : '' }] : []));
}
