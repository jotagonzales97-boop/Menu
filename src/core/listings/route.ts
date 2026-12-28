/* The stops of a day and the way to a map through them. */
import type { Moment } from '../events/calendar';

export const HOURS: readonly Moment[] = ['morning', 'noon', 'afternoon', 'night'];

export interface Stop {
  name: string;
  moments: readonly Moment[];
  day: string;
  trip: boolean;
}

/** Address of a map that goes through the places in order; empty without places. */
export function routeUrl(base: string, stops: readonly string[], max: number): string {
  const way = stops.slice(0, max).map(encodeURIComponent);
  const end = way.pop();
  if (!end) return '';
  return `${base}&destination=${end}${way.length ? `&waypoints=${way.join('%7C')}` : ''}`;
}
