/** Price of a stay. Pure: money in integer cents, dates as "yyyy-mm-dd". */
export interface Rates {
  /** Price of one night by number of guests (first = one guest); the last one holds for any more. */
  rates: readonly number[];
  /** The price is per bed: it multiplies by the guests. */
  perPerson: boolean;
  maxGuests: number;
  /** Students of the school pay less for this room. */
  studentRate: boolean;
}

const DAY_MS = 86_400_000;

/** Nights between two days; 0 when a date is missing, broken or not after the arrival. */
export function nightsBetween(arrival: string, departure: string): number {
  const span = (Date.parse(departure) - Date.parse(arrival)) / DAY_MS;
  return span > 0 ? Math.round(span) : 0;
}

export const addDays = (day: string, days: number): string => new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

export const clampGuests = (room: Rates, guests: number): number => Math.min(room.maxGuests, Math.max(1, Math.round(guests) || 1));

export const discounted = (cents: number, percent: number): number => Math.round((cents * (100 - percent)) / 100);

export function nightlyCents(room: Rates, guests: number, student: boolean, percent: number): number {
  const n = clampGuests(room, guests);
  const base = room.perPerson ? room.rates[0]! * n : room.rates[Math.min(n, room.rates.length) - 1]!;
  return student && room.studentRate ? discounted(base, percent) : base;
}

/** "18 USD", "15.50 USD". */
export const formatUsd = (cents: number, currency: string): string => `${cents % 100 ? (cents / 100).toFixed(2) : cents / 100} ${currency}`;
