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
  /** The portals of the first screen; `shape` and `photo` are printed by tools/brand/cut_portals.py. */
  portals: {
    middle: { stone: 'barroco', height: 1, shape: 0.6707, photo: [0.2854, 0.5139, 0.4312, 0.4834] },
    left: { stone: 'libertad', height: 0.82, shape: 0.7953, photo: [0.2349, 0.3377, 0.5313, 0.6599] },
    right: { stone: 'recoleta', height: 0.7, shape: 1.0067, photo: [0.1891, 0.1189, 0.6226, 0.8786] },
  } as Record<'left' | 'middle' | 'right', PortalShape>,
};

/** A stone portal: `height` as a share of the middle one, `shape` its width over its height, `photo` where the view goes (left, top, width, height, as shares of the portal). */
export interface PortalShape {
  stone: 'barroco' | 'libertad' | 'recoleta';
  height: number;
  shape: number;
  photo: [number, number, number, number];
}

export type SectionId = 'now' | 'doors' | 'day' | 'inn' | 'houses' | 'merch' | 'partners';
