import type { Stone } from './portals';

/** Home page: what it shows and where its buttons lead. */
export const home = {
  /** The parts under the first screen, in order. Take one out to switch it off, or move it: nothing else changes. */
  sections: ['now', 'doors', 'day', 'inn', 'houses', 'merch', 'partners'] as SectionId[],
  /** Addresses still to come from the owners. While one is empty its button leads to the contact part of the page. */
  links: { school: '', whatsapp: '' },
  /** Opens a place in the visitor's map: the address goes after it. */
  map: 'https://www.google.com/maps/search/?api=1&query=',
  /** Prints of the mascot from one stop of the day to the next: how many bounds, and how far they swing to the sides (0.5 = to the edge of their column). */
  trail: { bounds: 5, swing: 0.34, slope: 0.1 },
  /** The photos (places in assets.sucre) that stand still at both sides of the moving one. */
  sides: [4, 2],
  /** The portals of the first screen; `height` as a share of the one in the middle. */
  portals: {
    middle: { stone: 'barroco', height: 1 },
    left: { stone: 'libertad', height: 0.82 },
    right: { stone: 'recoleta', height: 0.7 },
  } as Record<'left' | 'middle' | 'right', { stone: Stone; height: number }>,
  /** The portal of each door to the guide, and of each stop of the day (morning to night); `width` as a share of its column. */
  doors: {
    alma: { stone: 'libertad', width: 1 },
    cocina: { stone: 'clasico', width: 1 },
    cronicas: { stone: 'barroco', width: 0.94 },
    carta: { stone: 'recoleta', width: 1 },
  } as Record<'alma' | 'cocina' | 'cronicas' | 'carta', { stone: Stone; width: number }>,
  day: [
    { stone: 'clasico', width: 0.96 },
    { stone: 'libertad', width: 0.96 },
    { stone: 'recoleta', width: 1 },
    { stone: 'barroco', width: 0.88 },
  ] as { stone: Stone; width: number }[],
};

export type SectionId = 'now' | 'doors' | 'day' | 'inn' | 'houses' | 'merch' | 'partners';
