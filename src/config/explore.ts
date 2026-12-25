/** What to do in the city: how each place is filed, and the feasts of the year. Texts are in strings/explore.ts and strings/guide.ts. */

/** Bolivia keeps the same time all year. */
export const CITY_UTC_OFFSET = -4;

export type PlaceCategory = 'see' | 'eat' | 'do' | 'shop';
export type MomentId = 'morning' | 'noon' | 'afternoon' | 'night';

/**
 * The places of the guide (by the key of their photo): category, best moments, and what to look up on the map.
 * `trip`: out of the city, it takes a day of its own. `far`: in the city, but not on foot. `closed`: days of the week it
 * does not open (0 = Sunday). `from`: the lowest entry, in bolivianos (both as seen in December 2026). They stand in the
 * order of the ranking: the team's to change, moving a line.
 */
export const places: Record<string, { category: PlaceCategory; moments: MomentId[]; query: string; trip?: true; far?: true; closed?: number[]; from?: number }> = {
  libertad: { category: 'see', moments: ['morning', 'afternoon'], query: 'Casa de la Libertad, Plaza 25 de Mayo, Sucre, Bolivia', from: 10 },
  recoleta: { category: 'see', moments: ['afternoon'], query: 'Mirador de La Recoleta, Sucre, Bolivia' },
  cretacico: { category: 'see', moments: ['morning', 'noon'], query: 'Parque Cretácico, Sucre, Bolivia', far: true, closed: [1], from: 20 },
  glorieta: { category: 'see', moments: ['morning', 'afternoon'], query: 'Castillo de la Glorieta, Sucre, Bolivia', far: true, closed: [1], from: 10 },
  plaza: { category: 'see', moments: ['morning', 'noon', 'afternoon', 'night'], query: 'Plaza 25 de Mayo, Sucre, Bolivia' },
  neri: { category: 'see', moments: ['afternoon'], query: 'Convento San Felipe Neri, Sucre, Bolivia', closed: [0], from: 15 },
  bolivar: { category: 'see', moments: ['morning', 'afternoon'], query: 'Parque Simón Bolívar, Sucre, Bolivia' },
  santaclara: { category: 'see', moments: ['afternoon'], query: 'Museo del Convento de Santa Clara, Sucre, Bolivia', closed: [0] },
  orcko: { category: 'see', moments: ['morning', 'noon'], query: 'Cal Orcko, Sucre, Bolivia', far: true },
  cementerio: { category: 'see', moments: ['morning', 'afternoon'], query: 'Cementerio General, Sucre, Bolivia' },
  eiffel: { category: 'see', moments: ['night'], query: 'Torre Eiffel Parque Bolívar, Sucre, Bolivia' },
  catedral: { category: 'see', moments: ['night'], query: 'Catedral Metropolitana, Sucre, Bolivia' },
  socapampa: { category: 'do', moments: ['morning'], query: 'Socapampa, Chuquisaca, Bolivia', trip: true },
  maragua: { category: 'do', moments: ['morning'], query: 'Cráter de Maragua, Chuquisaca, Bolivia', trip: true },
  cascadas: { category: 'do', moments: ['morning'], query: 'Siete Cascadas, Sucre, Bolivia', trip: true },
  rupestres: { category: 'do', moments: ['morning'], query: 'Pinturas rupestres Incamachay, Chuquisaca, Bolivia', trip: true },
};

/**
 * The feasts that come back: rules read by core/events/calendar.ts. Movable feasts are counted from Easter Sunday.
 * `query`: what to look up on the map; `photo`: a key of assets.listings, or else `mark`: the woven creature (assets.doorMarks) that stands for it.
 */
export const feasts = [
  { id: 'market', when: { weekday: 0 }, query: 'Tarabuco, Chuquisaca, Bolivia', trip: true, photo: 'tarabuco' },
  { id: 'carnival', when: { easter: -48 }, mark: 'cocina' },
  { id: 'pujllay', when: { month: 3, weekday: 0, nth: 3 }, query: 'Tarabuco, Chuquisaca, Bolivia', trip: true, photo: 'pujllay' },
  { id: 'holyweek', when: { easter: -2 }, mark: 'carta' },
  { id: 'may', when: { month: 5, day: 25 }, photo: 'plaza', query: 'Plaza 25 de Mayo, Sucre, Bolivia' },
  { id: 'august', when: { month: 8, day: 6 }, photo: 'libertad', query: 'Casa de la Libertad, Sucre, Bolivia' },
  { id: 'guadalupe', when: { month: 9, day: 8 }, mark: 'carta' },
  { id: 'saints', when: { month: 11, day: 2 }, photo: 'cementerio', query: 'Cementerio General, Sucre, Bolivia' },
  { id: 'christmas', when: { month: 12, day: 25 } },
] as const;

export const explore = {
  /** The ranking of the home page: how many are asked about at a time. */
  round: 3,
  /** Where the source of a free photo is. */
  commons: 'https://commons.wikimedia.org/?curid=',
  /** With everything mixed, one card of every so many is of who pays or of the house. */
  every: 4,
  /** And only the feasts that are this many days away or fewer; the category has them all. */
  soon: 14,
  /** The cards: how far (px) or how fast (px/ms) one is dragged to be decided, how much it leans, and how long it takes to leave. */
  swipe: { threshold: 90, flick: 0.45, tilt: 0.05, outMs: 460, tap: 8 },
  /** From this width on, filters, card and details stand side by side. */
  wide: '(min-width: 1080px)',
  /** The route: a map with the places in order, on foot or not, and a chat to send them to. */
  route: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
  drive: 'https://www.google.com/maps/dir/?api=1&travelmode=driving',
  /** Hours the visitor picked by hand for the stops. */
  hoursKey: 'megusta.guide.hours',
  /** And the days, the notes and the first day of the stay. */
  daysKey: 'megusta.guide.days',
  notesKey: 'megusta.guide.notes',
  startKey: 'megusta.guide.start',
  /** Days the planner shows. */
  stay: 7,
  /** What can be asked of the food, in the order of its buttons. */
  tastes: ['saltena', 'chorizo', 'lunch', 'coffee', 'dinner', 'sweet', 'breakfast', 'veggie'],
  chat: 'https://wa.me/',
  /** Longest message (as it goes in the address) that takes the maps with it. */
  maxChat: 6000,
  /** The map takes no more stops than this in one link. */
  maxStops: 9,
};
