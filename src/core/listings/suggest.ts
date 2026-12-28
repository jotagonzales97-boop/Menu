/* What to do each day of a stay: from the ranking, minding the hour, the closed days, the dates and the rain. */
import type { Moment } from '../events/calendar';
import { shut, type Visit } from './week';

export interface Idea extends Visit {
  /** Under a roof: what a day of rain asks for. */
  indoor: boolean;
  tastes: readonly string[];
}

export type IdeaSlot = Moment | 'dated' | 'trip';

export interface PlanDay<T> {
  day: string;
  rainy: boolean;
  stops: { item: T; slot: IdeaSlot }[];
}

/** A trip on the third day, and again every so many. */
const TRIP_AT = 2;
const TRIP_EVERY = 3;
const DATED = 2;

/**
 * `pool` comes in the order of the ranking and nothing in it is used twice. A trip is never put on a day of rain or on
 * arrival: it waits for the next dry one. `swapped`: what the visitor asked to change, in the order it was asked; each
 * one is replaced where it stood, and the rest of the plan stays as it was.
 */
export function suggest<T extends Idea>(pool: readonly T[], days: readonly { day: string; rainy: boolean }[], swapped: Iterable<string> = []): PlanDay<T>[] {
  const used = new Set<string>();
  /** Where each stop came from, to find another of its kind. */
  const kinds = new Map<string, (t: T) => boolean>();
  const choose = (day: string, rainy: boolean, fits: (t: T) => boolean): T | undefined => {
    const free = pool.filter((t) => !used.has(t.name) && !shut(t, day) && fits(t));
    return (rainy && free.find((t) => t.indoor)) || free[0];
  };
  let owed = 0;
  const plan = days.map(({ day, rainy }, i): PlanDay<T> => {
    const stops: PlanDay<T>['stops'] = [];
    const pick = (slot: IdeaSlot, fits: (t: T) => boolean): boolean => {
      const item = choose(day, rainy, fits);
      if (!item) return false;
      used.add(item.name);
      kinds.set(item.name, fits);
      stops.push({ item, slot });
      return true;
    };
    const done = { day, rainy, stops };
    const at = (t: T, m: Moment) => !t.moments.length || t.moments.includes(m);
    const sight = (m: Moment) => pick(m, (t) => !t.meal && !t.trip && !t.day && at(t, m));
    const meal = (m: Moment) => pick(m, (t) => t.meal && !t.day && at(t, m));
    const away = i > 0 && !rainy;

    for (let n = 0; n < DATED && pick('dated', (t) => t.day === day && (!t.trip || away)); n++);
    if (i >= TRIP_AT && (i - TRIP_AT) % TRIP_EVERY === 0) owed++;
    // a date out of town takes the day, and so does the trip that was owed, or one when the city has nothing new left
    const seen = !choose(day, rainy, (t) => !t.meal && !t.trip && !t.day);
    const out = stops.some((s) => s.item.trip) || ((owed > 0 || seen) && away && pick('trip', (t) => t.trip && !t.day));
    if (out) {
      if (owed > 0) owed--;
      meal('night');
      return done;
    }
    // the first morning starts as the city does
    if (i === 0) pick('morning', (t) => t.meal && t.tastes.includes('saltena'));
    sight('morning');
    meal('noon');
    sight('afternoon');
    if (!meal('night')) sight('night');
    return done;
  });

  const no = new Set<string>();
  for (const name of swapped) {
    no.add(name);
    for (const { day, rainy, stops } of plan) {
      const at = stops.findIndex((s) => s.item.name === name);
      if (at < 0) continue;
      const fits = kinds.get(name)!;
      const gone = stops[at]!.item;
      // nothing new for that hour: one of the same kind from any other, rather than a hole
      const next = choose(day, rainy, (t) => !no.has(t.name) && fits(t)) ?? choose(day, rainy, (t) => !no.has(t.name) && !t.day && t.meal === gone.meal && t.trip === gone.trip);
      if (next) {
        used.add(next.name);
        kinds.set(next.name, fits);
        stops[at] = { item: next, slot: stops[at]!.slot };
      } else stops.splice(at, 1);
    }
  }
  return plan;
}
