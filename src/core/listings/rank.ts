/* Which listings show and in what order. Paying buys the place, never the recommendation. */
import { fold } from '../guide/deck';
import { PLANS, type Category, type Listing, type Plan } from './types';

/** The plan in force today: a paid one lasts to the end of its last day. */
export const planOn = (l: Listing, today: string): Plan => (l.plan !== 'free' && l.planUntil >= today ? l.plan : 'free');

/** Approved, and if it is an event, not over. */
export const showing = (l: Listing, today: string): boolean => l.status === 'live' && (l.kind !== 'event' || l.day >= today);

/** A number that changes every day, so that equals take turns at going first. */
function turn(id: string, today: string): number {
  let h = 2166136261;
  for (const c of today + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Paid plans first, then the team's push, then what the team recommends most, then by turns. */
export function ranked(list: readonly Listing[], today: string): Listing[] {
  const tier = (l: Listing) => PLANS.indexOf(planOn(l, today));
  return list
    .filter((l) => showing(l, today))
    .sort((a, b) => tier(b) - tier(a) || b.boost - a.boost || b.stars - a.stars || turn(a.id, today) - turn(b.id, today) || (a.id < b.id ? -1 : 1));
}

/** Those with a place on the home page. */
export const covers = (list: readonly Listing[], today: string): Listing[] => ranked(list, today).filter((l) => planOn(l, today) === 'cover');

/** Place in its category as the visitor sees it (1 = first), or 0 when it does not show. */
export const placeOf = (list: readonly Listing[], id: string, today: string): number => {
  const own = list.find((l) => l.id === id);
  return own ? ranked(list.filter((l) => l.category === own.category), today).findIndex((l) => l.id === id) + 1 : 0;
};

export interface Findable {
  name: string;
  short: string;
  category: Category;
}

/** Of a category (or `all`) and matching what was typed. */
export function find<T extends Findable>(items: readonly T[], category: Category | 'all', query: string): T[] {
  const q = fold(query);
  return items.filter((i) => (category === 'all' || i.category === category) && (!q || fold(`${i.name} ${i.short}`).includes(q)));
}

/** Share of the visits that went on to the business, as a whole percent. */
export const reach = (views: number, clicks: number): number => (views ? Math.min(100, Math.round((clicks / views) * 100)) : 0);
