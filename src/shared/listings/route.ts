/** The visitor's own list (the names kept anywhere on the site) and plan by days, on this device. */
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

/** The days the visitor is here: from the day of arrival, or from today. */
export function stayDays(today = cityNow(Date.now(), CITY_UTC_OFFSET).today): string[] {
  return span(start.value > today ? start.value : today, end.value, explore.stay, explore.maxStay);
}
