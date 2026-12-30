import { assets } from './assets';

/** The things of the catalogue. Sizes, prices and stock are changed from the panel. */
export const catalogue = [
  { id: 'shirt', group: 'wear', photos: [assets.merch.shirt, assets.merch.chest, assets.merch.sleeve], sizes: ['S', 'M', 'L', 'XL'] },
  { id: 'cap', group: 'wear', photos: [assets.merch.cap, assets.merch.capback], sizes: [''] },
  { id: 'badge', group: 'extras', photos: [assets.merch.badge], sizes: [''] },
  { id: 'pin', group: 'extras', photos: [assets.merch.pin], sizes: [''] },
  { id: 'notebook', group: 'paper', photos: [assets.merch.notebook], sizes: [''] },
  { id: 'pen', group: 'paper', photos: [assets.merch.pen], sizes: [''] },
] as const;

export type ProductId = (typeof catalogue)[number]['id'];
export const GROUPS = ['wear', 'extras', 'paper'] as const;

/** The offers to businesses there are from the start; the panel changes price, days and whether they are offered. */
export const offerSeed = [
  { plan: 'featured', days: 30, cents: 0, on: true },
  { plan: 'cover', days: 30, cents: 0, on: true },
] as const;

/** The demo panels: who stands at the counter, and how far away its made-up event is. */
export const DEMO_CASHIER = 'Cajero demo';
export const DEMO_EVENT_IN_MS = 10 * 24 * 60 * 60 * 1000;
