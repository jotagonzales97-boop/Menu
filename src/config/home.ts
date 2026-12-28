import type { Stone } from './portals';

/** Home page: what it shows and where its buttons lead. */
export const home = {
  /** The parts under the first screen, in order. Take one out to switch it off, or move it: nothing else changes. */
  sections: ['app', 'inn', 'houses', 'merch', 'partners'] as SectionId[],
  /** The pages that open inside the app, beside its groups. The letter waits for the owners: take off the comment to bring it back. */
  extras: ['cocina', 'cronicas' /* , 'carta' */] as readonly ('cocina' | 'cronicas' | 'carta')[],
  /** Addresses still to come from the owners. While one is empty its button leads to the contact part of the page. */
  links: { school: '', whatsapp: '' },
  /** Opens a place in the visitor's map: the address goes after it. */
  map: 'https://www.google.com/maps/search/?api=1&query=',
  /** The same map inside the page, and the way there from where one is. */
  embed: 'https://maps.google.com/maps?z=16&output=embed&q=',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=',
  /** The photos (places in assets.sucre) that stand still at both sides of the moving one. */
  sides: [4, 2],
  /** The portals of the first screen; `height` as a share of the one in the middle. */
  portals: {
    middle: { stone: 'barroco', height: 1 },
    left: { stone: 'libertad', height: 0.82 },
    right: { stone: 'recoleta', height: 0.7 },
  } as Record<'left' | 'middle' | 'right', { stone: Stone; height: number }>,
  /** Prints of the mascot from one stop of the day to the next: how many bounds, and how far they swing to the sides (0.5 = to the edge of their column). */
  trail: { bounds: 5, swing: 0.34, slope: 0.1 },
  /** The portal of each stop of the day, one after another; `width` as a share of its column. */
  day: [
    { stone: 'clasico', width: 0.96 },
    { stone: 'libertad', width: 0.96 },
    { stone: 'recoleta', width: 1 },
    { stone: 'barroco', width: 0.88 },
  ] as { stone: Stone; width: number }[],
};

export type SectionId = 'app' | 'inn' | 'houses' | 'merch' | 'partners';
