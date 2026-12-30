/** What to do in the city: how each place is filed, and the feasts of the year. Texts are in strings/explore.ts and strings/guide.ts. */

/** Bolivia keeps the same time all year. */
export const CITY_UTC_OFFSET = -4;

export type PlaceCategory = 'see' | 'eat' | 'do' | 'shop';
export type MomentId = 'morning' | 'noon' | 'afternoon' | 'night';

/**
 * The places of the guide (by the key of their photo): category, best moments, and what to look up on the map.
 * `trip`: out of the city, it takes a day of its own. `far`: in the city, but not on foot. `closed`: days of the week it
 * does not open (0 = Sunday). `from`: the lowest entry, in bolivianos (both as seen in December 2026). They stand in the
 * order of the ranking: the team's to change, moving a line. `indoor`: under a roof, for a day of rain.
 */
export const places: Record<string, { category: PlaceCategory; moments: MomentId[]; query: string; trip?: true; far?: true; closed?: number[]; from?: number; indoor?: true }> = {
  libertad: { category: 'see', moments: ['morning', 'afternoon'], query: 'Casa de la Libertad, Plaza 25 de Mayo, Sucre, Bolivia', from: 10, indoor: true },
  recoleta: { category: 'see', moments: ['afternoon'], query: 'Mirador de La Recoleta, Sucre, Bolivia' },
  cretacico: { category: 'see', moments: ['morning', 'noon'], query: 'Parque Cretácico, Sucre, Bolivia', far: true, closed: [1], from: 20 },
  glorieta: { category: 'see', moments: ['morning', 'afternoon'], query: 'Castillo de la Glorieta, Sucre, Bolivia', far: true, closed: [1], from: 10 },
  plaza: { category: 'see', moments: ['morning', 'noon', 'afternoon', 'night'], query: 'Plaza 25 de Mayo, Sucre, Bolivia' },
  neri: { category: 'see', moments: ['afternoon'], query: 'Convento San Felipe Neri, Sucre, Bolivia', closed: [0], from: 15 },
  bolivar: { category: 'see', moments: ['morning', 'afternoon'], query: 'Parque Simón Bolívar, Sucre, Bolivia' },
  santaclara: { category: 'see', moments: ['afternoon'], query: 'Museo del Convento de Santa Clara, Sucre, Bolivia', closed: [0], indoor: true },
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

/** Which places answer to each liking, for the guide that asks (food goes by the places to eat, feasts by their date). */
export const likes = {
  culture: ['libertad', 'neri', 'santaclara', 'plaza', 'glorieta', 'catedral', 'cementerio', 'rupestres'],
  food: [],
  nature: ['cascadas', 'socapampa', 'maragua', 'bolivar', 'cretacico', 'orcko'],
  views: ['recoleta', 'neri', 'eiffel'],
  night: ['catedral', 'eiffel', 'plaza'],
  party: [],
} as const;

/** What a person may write to the guide, in either language, by what it is taken to mean. Without accents. */
export const asked = {
  culture: ['historia', 'museo', 'iglesia', 'convento', 'cultura', 'history', 'museum', 'church', 'culture'],
  food: ['comer', 'comida', 'almorzar', 'almuerzo', 'cenar', 'cena', 'desayun', 'saltena', 'restaurante', 'cafe', 'hambre', 'eat', 'food', 'lunch', 'dinner', 'breakfast', 'hungry'],
  nature: ['naturaleza', 'cascada', 'caminar', 'montana', 'aire libre', 'dinosaurio', 'nature', 'hike', 'waterfall', 'outdoor', 'dinosaur'],
  views: ['mirador', 'vista', 'atardecer', 'foto', 'view', 'sunset', 'photo'],
  night: ['noche', 'bar', 'trago', 'night', 'drink'],
  party: ['fiesta', 'baile', 'musica', 'evento', 'party', 'dance', 'music', 'festival', 'event'],
  family: ['familia', 'nino', 'hijo', 'papa', 'mama', 'family', 'kid', 'child', 'parents'],
  free: ['gratis', 'sin pagar', 'free'],
  cheap: ['barato', 'economico', 'poco dinero', 'cheap', 'budget'],
  /** What "cheap" comes to, in bolivianos. */
  cheapUpTo: 25,
} as const;

export const explore = {
  /** How many places the guide recommends at a time. */
  advice: 6,
  /** The ranking of the home page: how many are asked about at a time. */
  round: 3,
  /** Where the source of a free photo is. */
  commons: 'https://commons.wikimedia.org/?curid=',
  /** With everything mixed, one card of every so many is of who pays or of the house. */
  every: 4,
  /** And only the feasts that are this many days away or fewer; the category has them all. */
  soon: 14,
  /** The cards: how far (px) or how fast (px/ms) one is dragged to be decided, how much it leans, how long it takes to leave, and before that to be woven in red when it is kept. */
  swipe: { threshold: 90, flick: 0.45, tilt: 0.05, outMs: 460, weaveMs: 420, tap: 8 },
  /** The route: a map with the places in order, on foot or not, and a chat to send them to. */
  route: 'https://www.google.com/maps/dir/?api=1&travelmode=walking',
  drive: 'https://www.google.com/maps/dir/?api=1&travelmode=driving',
  /** The visitor's plan (what stands on which day) and the dates of the stay. */
  planKey: 'megusta.guide.plan',
  /** At what time of the first day one arrives, and of the last one leaves. */
  hoursKey: 'megusta.guide.hours',
  wentKey: 'megusta.guide.went',
  travellerKey: 'megusta.guide.traveller',
  /** After this many things kept, the visitor is invited to keep their trip. */
  inviteAfter: 1,
  startKey: 'megusta.guide.start',
  endKey: 'megusta.guide.end',
  /** Days of a stay when no leaving date is given, and the most that are planned. */
  stay: 3,
  maxStay: 14,
  /** What can be asked of the food, in the order of its buttons. */
  tastes: ['saltena', 'chorizo', 'lunch', 'coffee', 'dinner', 'sweet', 'breakfast', 'veggie'],
  chat: 'https://wa.me/',
  /** The map takes no more stops than this in one link. */
  maxStops: 9,
};
