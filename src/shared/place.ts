import { appConfig } from '@/config/app';
import { accessFor, type Access, type Fix } from '@/core/geo';

/** What the phone said about where it is: a position, or why there is none. */
export interface Reading {
  fix: Fix | null;
  why: 'denied' | 'unavailable' | null;
}

const area = appConfig.orderArea;
let cached: { at: number; fix: Fix } | null = null;

/** Asks the phone for its position (this is what shows the browser's permission prompt the first time). */
export function readPosition(maxAgeSec: number = 0): Promise<Reading> {
  if (cached && Date.now() - cached.at <= maxAgeSec * 1000) return Promise.resolve({ fix: cached.fix, why: null });
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ fix: null, why: 'unavailable' });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const fix: Fix = { lat: p.coords.latitude, lon: p.coords.longitude, accuracyM: p.coords.accuracy };
        cached = { at: Date.now(), fix };
        resolve({ fix, why: null });
      },
      (e) => resolve({ fix: null, why: e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: area.timeoutSec * 1000, maximumAge: maxAgeSec * 1000 },
    );
  });
}

/** What the visitor's position means for ordering (see `accessFor`). */
export async function checkAccess(maxAgeSec: number = area.maxAgeSec): Promise<Access> {
  const r = await readPosition(maxAgeSec);
  return accessFor(r.fix, r.why, area.zones, area.maxSlackM);
}

/** Has the visitor already answered the browser's location question? (No prompt is shown by asking.) */
export async function permission(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  try {
    const s = await navigator.permissions.query({ name: 'geolocation' });
    return s.state;
  } catch {
    return 'unknown';
  }
}
