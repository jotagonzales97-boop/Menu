/** The visitor's own route: the names kept anywhere on the site, in one list on this device, and the hours picked for them. */
import { signal } from '@preact/signals';
import { explore } from '@/config/explore';
import { guide } from '@/config/guide';
import type { Moment } from '@/core/events/calendar';
import { parseSaved } from '@/core/guide/deck';
import { parseHours } from '@/core/listings/route';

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

export const route = signal<string[]>(read(guide.savedKey, parseSaved));
export const hours = signal<Record<string, Moment>>(read(explore.hoursKey, parseHours));

export function setRoute(names: string[]): void {
  route.value = names;
  write(guide.savedKey, names);
}

export const toggleStop = (name: string): void => setRoute(route.value.includes(name) ? route.value.filter((n) => n !== name) : [...route.value, name]);

export function setHour(name: string, hour: Moment): void {
  hours.value = { ...hours.value, [name]: hour };
  write(explore.hoursKey, hours.value);
}
