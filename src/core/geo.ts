/** A circle on the map where ordering is allowed (the cafe, the school). */
export interface Zone {
  id: string;
  lat: number;
  lon: number;
  radiusM: number;
}

/** A position reported by the device. */
export interface Fix {
  lat: number;
  lon: number;
  /** How far off the device says it may be, in metres. */
  accuracyM: number;
}

/** Can this visitor place an order from where they are? */
export type Access = 'allowed' | 'outside' | 'denied' | 'unavailable';

const EARTH_M = 6371008.8;
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Great-circle distance in metres between two points (haversine). */
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** True when the fix is inside any zone. A poor fix gets the benefit of the doubt up to `maxSlackM`. */
export function inZones(fix: Fix, zones: readonly Zone[], maxSlackM: number): boolean {
  const slack = Math.min(Math.max(0, fix.accuracyM), maxSlackM);
  return zones.some((z) => distanceM(fix, z) <= z.radiusM + slack);
}

/**
 * What a position means for ordering. No zones configured = ordering is open to everybody (the area is
 * not set up yet), whatever the position. Without a fix the reason is why we have none.
 */
export function accessFor(fix: Fix | null, why: 'denied' | 'unavailable' | null, zones: readonly Zone[], maxSlackM: number): Access {
  if (zones.length === 0) return 'allowed';
  if (!fix) return why ?? 'unavailable';
  return inZones(fix, zones, maxSlackM) ? 'allowed' : 'outside';
}
