/** The visitor's own list (the names kept anywhere on the site) and plan by days, on this device. */
import type { Moment } from '@/core/events/calendar';
import { HOURS } from '@/core/listings/route';
import { signal } from '@preact/signals';
import { CITY_UTC_OFFSET, explore } from '@/config/explore';
import { guide } from '@/config/guide';
import { cityNow } from '@/core/events/calendar';
import { parseSaved } from '@/core/guide/deck';
import { parsePlan, type Planned } from '@/core/listings/itinerary';
import { isDay, span } from '@/core/listings/week';

function read<T>(key: string, parse: (raw: string | null) => T): T {
  try {
    return parse(localStorage.getItem(key));
  } catch {
    return parse(null);
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private browsing: it lasts as long as the page
  }
}

/** A date stored as a JSON string. */
const date = (raw: string | null): string => (isDay(raw?.slice(1, -1)) ? raw!.slice(1, -1) : '');

export const route = signal<string[]>(read(guide.savedKey, parseSaved));
/** What stands on which day; null while the visitor has changed nothing and sees the suggestion. */
export const plan = signal<Planned[] | null>(read(explore.planKey, parsePlan));
/** First and last day of the stay; empty = today, and the usual length. */
export const start = signal<string>(read(explore.startKey, date));
export const end = signal<string>(read(explore.endKey, date));
/** What was passed over, for as long as the site stays open: coming back does not show it again. */
export const passed = signal<readonly string[]>([]);

export function setRoute(names: string[]): void {
  route.value = names;
  write(guide.savedKey, names);
}

export const toggleStop = (name: string): void => setRoute(route.value.includes(name) ? route.value.filter((n) => n !== name) : [...route.value, name]);

export function setPlan(next: Planned[] | null): void {
  plan.value = next;
  write(explore.planKey, next);
}

export function setDates(from: string, to: string): void {
  start.value = from;
  end.value = to;
  write(explore.startKey, from);
  write(explore.endKey, to);
}

/** When they arrive on the first day and leave on the last. */
export interface Hours {
  arrive: Moment;
  leave: Moment;
}
export const hours = signal<Hours>(
  read(explore.hoursKey, (raw) => {
    const all = JSON.parse(raw ?? 'null') as Hours | null;
    return { arrive: HOURS.includes(all?.arrive as Moment) ? all!.arrive : 'morning', leave: HOURS.includes(all?.leave as Moment) ? all!.leave : 'night' };
  }),
);
export function setHours(next: Hours): void {
  hours.value = next;
  write(explore.hoursKey, next);
}

/** What they said they did go to. */
export const went = signal<string[]>(read(explore.wentKey, parseSaved));
export function setWent(names: string[]): void {
  went.value = names;
  write(explore.wentKey, names);
}

/** Who keeps a trip: their name, or that they said "not now". In test mode it lives only here. */
export interface Traveller {
  name: string;
  email: string;
}
export const traveller = signal<Traveller | null>(read(explore.travellerKey, (raw) => (raw ? (JSON.parse(raw) as Traveller) : null)));
export function setTraveller(next: Traveller): void {
  traveller.value = next;
  write(explore.travellerKey, next);
}

/** The days of the visit: a stay that has begun keeps its past days until it is over; otherwise from today. */
export function stayDays(today = cityNow(Date.now(), CITY_UTC_OFFSET).today): string[] {
  const begun = start.value > today || (!!start.value && end.value >= today);
  return span(begun ? start.value : today, end.value, explore.stay, explore.maxStay);
}
