/** How hard it is to flood the counter with orders from one phone. All values come from config. */
export interface OrderLimits {
  /** Most units in one order. */
  maxItems: number;
  /** Longest note (product or order), in characters. */
  maxNoteChars: number;
  /** Seconds to wait between two orders. */
  cooldownSec: number;
  /** Most orders in any rolling hour. */
  perHour: number;
}

export type PlaceCheck = { ok: true } | { ok: false; reason: 'cooldown' | 'hourly'; waitSec: number };

const HOUR_MS = 3_600_000;

/** `placed` = timestamps (ms) of the orders this phone already placed. */
export function checkPlace(placed: readonly number[], now: number, limits: OrderLimits): PlaceCheck {
  const recent = placed.filter((t) => t > now - HOUR_MS && t <= now).sort((a, b) => a - b);
  const last = recent[recent.length - 1];
  if (last !== undefined && now - last < limits.cooldownSec * 1000) {
    return { ok: false, reason: 'cooldown', waitSec: Math.ceil((limits.cooldownSec * 1000 - (now - last)) / 1000) };
  }
  if (recent.length >= limits.perHour) {
    const oldest = recent[recent.length - limits.perHour] ?? now;
    return { ok: false, reason: 'hourly', waitSec: Math.ceil((oldest + HOUR_MS - now) / 1000) };
  }
  return { ok: true };
}

/** The list with this order added; entries older than an hour are forgotten. */
export function recordPlace(placed: readonly number[], now: number): number[] {
  return [...placed.filter((t) => t > now - HOUR_MS && t <= now), now];
}

/** A free-text note made safe for the invoice: no control characters, one line of spaces, trimmed, capped. */
export function cleanNote(text: string, maxChars: number): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, Math.max(0, maxChars));
}
