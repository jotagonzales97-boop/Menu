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
 * arrival: it waits for the next dry one.
 */
export function suggest<T extends Idea>(pool: readonly T[], days: readonly { day: string; rainy: boolean }[]): PlanDay<T>[] {
  const used = new Set<string>();
  const choose = (day: string, rainy: boolean, fits: (t: T) => boolean): T | undefined => {
    const free = pool.filter((t) => !used.has(t.name) && !shut(t, day) && fits(t));
    return (rainy && free.find((t) => t.indoor)) || free[0];
  };
  let owed = 0;
  return days.map(({ day, rainy }, i): PlanDay<T> => {
    const stops: PlanDay<T>['stops'] = [];
    const pick = (slot: IdeaSlot, fits: (t: T) => boolean): boolean => {
      const item = choose(day, rainy, fits);
      if (!item) return false;
      used.add(item.name);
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
}

/**
 * Something else for the place of `gone`: of its kind and good at that hour if there is any, and never one of `no`
 * (what is already on the plan, or was turned down).
 */
export function other<T extends Idea>(pool: readonly T[], gone: T, slot: IdeaSlot, { day, rainy }: { day: string; rainy: boolean }, no: ReadonlySet<string>): T | undefined {
  const free = pool.filter((t) => t.name !== gone.name && !no.has(t.name) && !t.day && t.meal === gone.meal && t.trip === gone.trip && !shut(t, day));
  const then = free.filter((t) => !t.moments.length || slot === 'trip' || slot === 'dated' || t.moments.includes(slot));
  const list = then.length ? then : free;
  return (rainy && list.find((t) => t.indoor)) || list[0];
}
