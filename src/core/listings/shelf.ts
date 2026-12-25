/* The pile of "what to do": what is in it and in what order. */
import { fold } from '../guide/deck';
import type { Moment } from '../events/calendar';

/** How the page files what there is: what to see, where to eat, trips, feasts, and the rest of the listings. */
export const SHELVES = ['see', 'eat', 'trip', 'fest', 'more'] as const;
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
  /** Too far to go on foot. */
  far: boolean;
  /** What one eats there (config/explore.ts `tastes`); empty for what is not food. */
  tastes: readonly string[];
  /** What it costs at least, in bolivianos; 0 = free or not known. */
  from: number;
  /** yyyy-mm-dd of what happens on one day only. */
  day: string;
  /** Paid for, or of the house: it is dealt among the rest. */
  guest: boolean;
}

/** What a meal costs at least: up to the first figure, between the two, or more (bolivianos). */
export const BUDGETS = ['any', 'low', 'mid', 'high'] as const;
export type Budget = (typeof BUDGETS)[number];
export const BUDGET_STEPS = [25, 60] as const;

const costs = (from: number): Budget => (from <= 0 ? 'any' : from <= BUDGET_STEPS[0] ? 'low' : from <= BUDGET_STEPS[1] ? 'mid' : 'high');

export interface Wish {
  shelf: Shelf | 'all';
  when: Moment | 'any';
  query: string;
  free: boolean;
  family: boolean;
  /** Only what is reached on foot. */
  near: boolean;
  taste: string;
  budget: Budget;
}

export const ANYTHING: Wish = { shelf: 'all', when: 'any', query: '', free: false, family: false, near: false, taste: 'any', budget: 'any' };

/** Another group asks for other things: what the last one offered is let go, the search stays. */
export const onShelf = (w: Wish, shelf: Wish['shelf']): Wish => ({ ...ANYTHING, query: w.query, shelf });

/** How many things are asked for besides the group. */
export const asks = (w: Wish): number => [w.when !== 'any', w.free, w.family, w.near, w.taste !== 'any', w.budget !== 'any', !!w.query.trim()].filter(Boolean).length;

/** Those that fit everything asked for; the search also reads what it is, without accents. */
export function fitting<T extends Thing>(things: readonly T[], w: Wish): T[] {
  const q = fold(w.query);
  return things.filter(
    (t) =>
      (w.shelf === 'all' || t.shelves.includes(w.shelf)) &&
      (w.when === 'any' || !t.moments.length || t.moments.includes(w.when)) &&
      (!w.free || t.free) &&
      (!w.family || t.family) &&
      (!w.near || (!t.far && !t.shelves.includes('trip'))) &&
      (w.taste === 'any' || t.tastes.includes(w.taste)) &&
      (w.budget === 'any' || costs(t.from) === w.budget) &&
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

/** Those of the ranking that are being asked about: three at a time, the ones of the first without an answer. */
export function round<T extends { name: string }>(ranked: readonly T[], answered: (name: string) => boolean, size: number): { start: number; three: T[] } {
  const at = ranked.findIndex((t) => !answered(t.name));
  const start = Math.floor((at < 0 ? Math.max(0, ranked.length - 1) : at) / size) * size;
  return { start, three: ranked.slice(start, start + size) };
}
