/* The visitor's days: what stands on each one, in the order the day goes. */
import type { Moment } from '../events/calendar';
import { HOURS } from './route';
import type { IdeaSlot } from './suggest';
import { isDay } from './week';

export interface Planned {
  name: string;
  day: string;
  slot: IdeaSlot;
}

export const ORDER: readonly IdeaSlot[] = ['morning', 'trip', 'noon', 'dated', 'afternoon', 'night'];

export const ofDay = (plan: readonly Planned[], day: string): Planned[] => plan.filter((p) => p.day === day).sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));

/** Puts a name on a day and an hour; if it already stood somewhere, it moves. */
export const put = (plan: readonly Planned[], name: string, day: string, slot: IdeaSlot): Planned[] => [...plan.filter((p) => p.name !== name), { name, day, slot }];

export const drop = (plan: readonly Planned[], name: string): Planned[] => plan.filter((p) => p.name !== name);

/** Where a new thing falls on a day: its own kind of slot, or the emptiest of the hours it is good at. */
export function freeSlot(item: { moments: readonly Moment[]; trip: boolean; day: string }, there: readonly Planned[]): IdeaSlot {
  if (item.day) return 'dated';
  if (item.trip) return 'trip';
  const good = item.moments.length ? HOURS.filter((h) => item.moments.includes(h)) : HOURS;
  const load = (h: Moment) => there.filter((p) => p.slot === h).length;
  return good.reduce((best, h) => (load(h) < load(best) ? h : best));
}

/** The plan as stored; null when the visitor has not made one. */
export function parsePlan(raw: string | null): Planned[] | null {
  try {
    const all: unknown = JSON.parse(raw ?? 'null');
    if (!Array.isArray(all)) return null;
    return all.flatMap((p: Partial<Planned> | null) => (p && typeof p.name === 'string' && isDay(p.day) && ORDER.includes(p.slot!) ? [{ name: p.name, day: p.day, slot: p.slot! }] : []));
  } catch {
    return null;
  }
}
