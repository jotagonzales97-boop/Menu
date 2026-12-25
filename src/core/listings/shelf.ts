/* The pile of "what to do": what is in it and in what order. */
import { fold } from '../guide/deck';
import type { Moment } from '../events/calendar';

/** How the page files what there is: the categories of the listings, plus the trips and the feasts. */
export const SHELVES = ['see', 'eat', 'trip', 'fest', 'do', 'shop', 'sleep', 'learn'] as const;
export type Shelf = (typeof SHELVES)[number];

export interface Thing {
  name: string;
  kind: string;
  short: string;
  shelves: readonly Shelf[];
  /** Best parts of the day; empty = any. */
  moments: readonly Moment[];
  free: boolean;
  family: boolean;
  /** yyyy-mm-dd of what happens on one day only. */
  day: string;
  /** Paid for, or of the house: it is dealt among the rest. */
  guest: boolean;
}

export interface Wish {
  shelf: Shelf | 'all';
  when: Moment | 'any';
  query: string;
  free: boolean;
  family: boolean;
}

export const ANYTHING: Wish = { shelf: 'all', when: 'any', query: '', free: false, family: false };

/** Those that fit everything asked for; the search also reads what it is, without accents. */
export function fitting<T extends Thing>(things: readonly T[], w: Wish): T[] {
  const q = fold(w.query);
  return things.filter(
    (t) =>
      (w.shelf === 'all' || t.shelves.includes(w.shelf)) &&
      (w.when === 'any' || !t.moments.length || t.moments.includes(w.when)) &&
      (!w.free || t.free) &&
      (!w.family || t.family) &&
      (!q || fold(`${t.name} ${t.kind} ${t.short}`).includes(q)),
  );
}

/** One guest in every so many cards, in their order; the ones left over go at the end. */
export function deal<T>(rest: readonly T[], guests: readonly T[], every: number): T[] {
  const out: T[] = [];
  const waiting = [...guests];
  rest.forEach((t, i) => {
    out.push(t);
    if ((i + 1) % (every - 1) === 0 && waiting.length) out.push(waiting.shift()!);
  });
  return [...out, ...waiting];
}

/**
 * The pile for what was asked. A category, or a search, gives it all in its own order (dates by date). With everything
 * mixed, what happens today comes first and what happens soon a couple of cards later, what is far away waits in its
 * category, and the guests are dealt in between.
 */
export function pile<T extends Thing>(things: readonly T[], w: Wish, today: string, until: string, every: number): T[] {
  const fit = fitting(things, w);
  const byDay = (a: T, b: T) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
  if (w.shelf === 'fest') return fit.sort(byDay);
  if (w.shelf !== 'all' || w.query.trim()) return fit;
  const dated = fit.filter((t) => t.day && t.day <= until && !t.guest).sort(byDay);
  const always = fit.filter((t) => !t.day && !t.guest);
  return deal([...dated.filter((t) => t.day === today), ...always.slice(0, 2), ...dated.filter((t) => t.day > today), ...always.slice(2)], fit.filter((t) => t.guest), every);
}
