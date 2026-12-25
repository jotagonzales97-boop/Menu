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
  /** The photos (keys of assets.sucre) that stand still at both sides of the moving one. */
  sides: [2, 4],
};

export type SectionId = 'now' | 'doors' | 'day' | 'inn' | 'houses' | 'merch' | 'partners';
