/** Home page: what it shows and where its buttons lead. */
export const home = {
  /** The parts under the first screen, in order. Take one out to switch it off, or move it: nothing else changes. */
  sections: ['doors', 'day', 'inn', 'school', 'cafe', 'merch', 'partners'] as SectionId[],
  /** Addresses still to come from the owners. While one is empty its button leads to the contact part of the page. */
  links: { school: '', whatsapp: '' },
  /** Opens a place in the visitor's map: the address goes after it. */
  map: 'https://www.google.com/maps/search/?api=1&query=',
  /** The photos (keys of assets.sucre) that stand still at both sides of the moving one. */
  sides: [2, 4],
};

export type SectionId = 'doors' | 'day' | 'inn' | 'school' | 'cafe' | 'merch' | 'partners';
