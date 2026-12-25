/** The visitor's own list: the names kept anywhere on the site, on this device, with their days and hours, and the visitor's notes. */
import { signal } from '@preact/signals';
import { explore } from '@/config/explore';
import { guide } from '@/config/guide';
import type { Moment } from '@/core/events/calendar';
import { parseSaved } from '@/core/guide/deck';
import { parseHours } from '@/core/listings/route';
import { isDay, parseDays, parseNotes, type Note } from '@/core/listings/week';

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

export const days = signal<Record<string, string>>(read(explore.daysKey, parseDays));
export const notes = signal<Note[]>(read(explore.notesKey, parseNotes));
/** First day of the stay; empty = today. */
export const start = signal<string>(read(explore.startKey, (raw) => (isDay(raw?.slice(1, -1)) ? raw!.slice(1, -1) : '')));
/** What was passed over, for as long as the site stays open: coming back does not show it again. */
export const passed = signal<readonly string[]>([]);

export function setRoute(names: string[]): void {
  route.value = names;
  write(guide.savedKey, names);
}

export const toggleStop = (name: string): void => setRoute(route.value.includes(name) ? route.value.filter((n) => n !== name) : [...route.value, name]);

export function setHour(name: string, hour: Moment): void {
  hours.value = { ...hours.value, [name]: hour };
  write(explore.hoursKey, hours.value);
}

/** Puts a stop on a day (empty = no day yet). */
export function setDay(name: string, day: string): void {
  days.value = { ...days.value, [name]: day };
  write(explore.daysKey, days.value);
}

/** The whole week at once, as it was arranged. */
export function setWeek(week: { days: Record<string, string>; hours: Record<string, Moment> }): void {
  days.value = week.days;
  hours.value = week.hours;
  write(explore.daysKey, days.value);
  write(explore.hoursKey, hours.value);
}

export function setNotes(list: Note[]): void {
  notes.value = list;
  write(explore.notesKey, list);
}

export function setStart(day: string): void {
  start.value = day;
  write(explore.startKey, day);
}
