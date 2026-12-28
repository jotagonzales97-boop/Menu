/** A day of the visitor's plan in their map. */
import { explore } from '@/config/explore';
import { routeUrl } from '@/core/listings/route';
import type { Item } from './show';

/** A map that goes through the places in order, on foot or not. What has no place of its own (a feast in all the city) is not a stop. */
export function routeOf(all: readonly Item[]): string {
  const stops = all.filter((s) => s.query || s.address);
  return routeUrl(stops.some((s) => s.far || s.trip) ? explore.drive : explore.route, stops.map((s) => s.query || s.address), explore.maxStops);
}
