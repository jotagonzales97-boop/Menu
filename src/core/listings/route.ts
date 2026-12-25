/* The visitor's route: its stops through the day, and the way to a map. */
import type { Moment } from '../events/calendar';

export const HOURS: readonly Moment[] = ['morning', 'noon', 'afternoon', 'night'];

/** The parts of a route: the hours of the day, what has none, what has its own date and what takes a day apart. */
export const SLOTS = [...HOURS, 'any', 'dated', 'trip'] as const;
export type Slot = (typeof SLOTS)[number];

export interface Stop {
  name: string;
  moments: readonly Moment[];
  day: string;
  trip: boolean;
}

/**
 * Puts each stop in its part of the day: where the visitor said, or at its best hour. A stop that is good at several
 * goes to the one with the fewest, so that no part of the day is left empty while another overflows.
 */
export function dayPlan<T extends Stop>(stops: readonly T[], chosen: Readonly<Record<string, Moment>> = {}): { slot: Slot; stops: T[] }[] {
  const at = new Map<T, Slot>();
  const load = (h: Slot) => [...at.values()].filter((s) => s === h).length;
  for (const s of stops) {
    const only = s.day ? 'dated' : s.trip ? 'trip' : (chosen[s.name] ?? (s.moments.length === 0 ? 'any' : s.moments.length === 1 ? s.moments[0] : undefined));
    if (only) at.set(s, only);
  }
  for (const s of stops) if (!at.has(s)) at.set(s, HOURS.filter((h) => s.moments.includes(h)).reduce((best, h) => (load(h) < load(best) ? h : best)));
  return SLOTS.map((slot) => ({ slot, stops: stops.filter((s) => at.get(s) === slot) })).filter((p) => p.stops.length);
}

/** The hours picked by hand, as stored; anything unexpected is left out. */
export function parseHours(raw: string | null): Record<string, Moment> {
  try {
    const all: unknown = JSON.parse(raw ?? '{}');
    if (!all || typeof all !== 'object' || Array.isArray(all)) return {};
    return Object.fromEntries(Object.entries(all).filter((e): e is [string, Moment] => HOURS.includes(e[1] as Moment)));
  } catch {
    return {};
  }
}

/** Address of a map that goes through the places in order; empty without places. */
export function routeUrl(base: string, stops: readonly string[], max: number): string {
  const way = stops.slice(0, max).map(encodeURIComponent);
  const end = way.pop();
  if (!end) return '';
  return `${base}&destination=${end}${way.length ? `&waypoints=${way.join('%7C')}` : ''}`;
}
