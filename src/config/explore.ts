/** What to do in the city: how each place is filed, and the feasts of the year. Texts are in strings/explore.ts and strings/guide.ts. */

/** Bolivia keeps the same time all year. */
export const CITY_UTC_OFFSET = -4;

export type PlaceCategory = 'see' | 'eat' | 'do' | 'shop';
export type MomentId = 'morning' | 'noon' | 'afternoon' | 'night';

/** The places of the guide (by the key of their photo): category, best moments, and what to look up on the map. */
export const places: Record<string, { category: PlaceCategory; moments: MomentId[]; query: string; photo?: false }> = {
  libertad: { category: 'see', moments: ['morning', 'afternoon'], query: 'Casa de la Libertad, Sucre, Bolivia' },
  glorieta: { category: 'see', moments: ['morning', 'afternoon'], query: 'Castillo de la Glorieta, Sucre, Bolivia' },
  cretacico: { category: 'do', moments: ['morning', 'noon'], query: 'Parque Cretácico, Sucre, Bolivia' },
  bolivar: { category: 'see', moments: ['morning', 'afternoon'], query: 'Parque Simón Bolívar, Sucre, Bolivia' },
  plaza: { category: 'see', moments: ['morning', 'noon', 'afternoon', 'night'], query: 'Plaza 25 de Mayo, Sucre, Bolivia' },
  recoleta: { category: 'see', moments: ['afternoon'], query: 'Mirador de La Recoleta, Sucre, Bolivia' },
  orcko: { category: 'do', moments: ['morning', 'noon'], query: 'Cal Orcko, Sucre, Bolivia' },
  neri: { category: 'see', moments: ['afternoon'], query: 'Convento San Felipe Neri, Sucre, Bolivia' },
  cementerio: { category: 'see', moments: ['morning', 'afternoon'], query: 'Cementerio General, Sucre, Bolivia' },
  eiffel: { category: 'see', moments: ['night'], query: 'Torre Eiffel Parque Bolívar, Sucre, Bolivia' },
  catedral: { category: 'see', moments: ['night'], query: 'Catedral Metropolitana, Sucre, Bolivia' },
  socapampa: { category: 'do', moments: ['morning'], query: 'Socapampa, Chuquisaca, Bolivia' },
  // the photo at hand is of another place: the woven tile stands in for it
  maragua: { category: 'do', moments: ['morning'], query: 'Cráter de Maragua, Chuquisaca, Bolivia', photo: false },
  cascadas: { category: 'do', moments: ['morning'], query: 'Siete Cascadas, Sucre, Bolivia' },
  rupestres: { category: 'do', moments: ['morning'], query: 'Pinturas rupestres Incamachay, Chuquisaca, Bolivia' },
};

/** The feasts that come back: rules read by core/events/calendar.ts. Movable feasts are counted from Easter Sunday. */
export const feasts = [
  { id: 'market', when: { weekday: 0 } },
  { id: 'carnival', when: { easter: -48 } },
  { id: 'pujllay', when: { month: 3, weekday: 0, nth: 3 } },
  { id: 'holyweek', when: { easter: -2 } },
  { id: 'may', when: { month: 5, day: 25 } },
  { id: 'august', when: { month: 8, day: 6 } },
  { id: 'guadalupe', when: { month: 9, day: 8 } },
  { id: 'saints', when: { month: 11, day: 2 } },
  { id: 'christmas', when: { month: 12, day: 25 } },
] as const;

export const explore = {
  /** How many suggestions for this moment the home page gives, and how many dates. */
  now: 3,
  dates: 3,
  /** The route: a map with the places in order, and a chat to send them to. */
  route: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
  chat: 'https://wa.me/',
  /** The map takes no more stops than this in one link. */
  maxStops: 9,
};
