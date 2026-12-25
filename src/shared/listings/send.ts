/** The visitor's week as a message, ready for a chat. */
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import type { Moment } from '@/core/events/calendar';
import { dayPlan, routeUrl } from '@/core/listings/route';
import { dayOf, weekday, type Note } from '@/core/listings/week';
import { dayName, type Item } from './show';

const w = T.week;

/** viernes 25 dic */
export const longDay = (day: string): string => `${w.days[weekday(day)]} ${dayName(day)}`;

/** A map that goes through the places in order, on foot or not. What has no place of its own (a feast in all the city) is not a stop. */
export function routeOf(all: readonly Item[]): string {
  const stops = all.filter((s) => s.query || s.address);
  return routeUrl(stops.some((s) => s.far || s.trip) ? explore.drive : explore.route, stops.map((s) => s.query || s.address), explore.maxStops);
}

export interface Week {
  stops: readonly Item[];
  days: readonly string[];
  chosen: Readonly<Record<string, string>>;
  hours: Readonly<Record<string, Moment>>;
  notes: readonly Note[];
}

function words({ stops, days, chosen, hours, notes }: Week, maps: boolean): string {
  const lines = (list: Item[]) => dayPlan(list, hours).flatMap((p) => p.stops.map((s) => `- ${p.slot === 'any' ? '' : `${w.slots[p.slot]}: `}${s.name}${s.facts.price ? ` (${s.facts.price})` : ''}${s.address ? `. ${s.address}` : ''}`));
  const parts = [...days, ''].flatMap((day) => {
    const here = stops.filter((s) => dayOf(s, chosen, days) === day);
    const said = notes.filter((n) => (days.includes(n.day) ? n.day : '') === day);
    if (!here.length && !said.length) return [];
    const map = maps && routeOf(dayPlan(here, hours).flatMap((p) => p.stops));
    return ['', `*${day ? longDay(day) : w.loose}*`, ...lines(here), ...said.map((n) => `- ${n.text}`), ...(map ? [`${w.route}: ${map}`] : [])];
  });
  return [`*${w.message}*`, ...parts, '', `${w.made}: ${location.origin}/explore`].join('\n');
}

/** Opens the chat with the whole week written; the visitor picks who gets it. A very long one goes without its maps. */
export function sendUrl(week: Week): string {
  const full = encodeURIComponent(words(week, true));
  return `${explore.chat}?text=${full.length < explore.maxChat ? full : encodeURIComponent(words(week, false))}`;
}
