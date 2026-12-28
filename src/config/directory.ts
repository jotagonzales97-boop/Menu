/** The directory of businesses and events. */
export const directory = {
  /** Supabase project (see supabase/schema.sql). While they are empty everything is kept in the visitor's own browser. */
  url: (import.meta.env.VITE_DIRECTORY_URL ?? '').replace(/\/$/, ''),
  key: import.meta.env.VITE_DIRECTORY_KEY ?? '',
  bucket: 'listing-photos',
  /** Price of a month on each paid plan, in cents of a boliviano. 0 = not set yet: the page says to ask. */
  monthly: { featured: 0, cover: 0 },
  /** Days a plan is extended by in the panel. */
  terms: [30, 90, 365],
  /** A photo is shrunk on the device to this side, in pixels, and lowered in quality until it weighs less than this. */
  photo: { side: 960, maxChars: 260_000 },
  /** The same for the extra pictures, which are seen smaller. */
  more: { side: 720, maxChars: 100_000 },
  /** The houses of the brand (ids of their listings) and their own pages. */
  own: { 'me-gusta-cafe': '/cafe', 'me-gusta-spanish': '/school', 'me-gusta-sucre-inn': '/lodging' } as Record<string, string>,
  countryCode: '591',
  /** A form filled in faster than this (ms) was not filled in by a person. */
  minFillMs: 4000,
};
