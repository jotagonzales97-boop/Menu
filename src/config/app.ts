/** Site-wide switches. Add a module id here to turn it on. */
export const appConfig = {
  /** Module shown at "/". */
  defaultModule: 'home',
  /** Addresses that moved: old links and saved pages open the new one. */
  moved: {
    '/explore': '/#ahora',
    '/explore/see': '/#ahora',
    '/explore/eat': '/#comer',
    '/explore/trip': '/#ahora',
    '/explore/fest': '/#ahora',
    '/explore/more': '/#ahora',
    '/explore/week': '/#plan',
    '/guide': '/#ahora',
    '/guide/alma': '/#ahora',
    '/guide/carta': '/#ahora',
  } as Record<string, string>,
  /** A page whose files are gone (a new version went up) loads again, once in this time. */
  reload: { key: 'reloaded-at', restMs: 20_000 },
  /** Once a page is up and quiet for this long, the ones a visitor usually opens next are fetched (`ahead` in app/modules.ts). */
  aheadMs: 2_500,
  /** After this long, what was seen is kept for when there is no internet (app/offline.ts). */
  offlineMs: 6_000,
  /** Optional URL of a remote menu.json (one cached request). Empty = bundled only. */
  remoteMenuUrl: import.meta.env.VITE_MENU_URL ?? '',
  /** localStorage key prefix; bump the version when a stored shape changes. */
  storagePrefix: 'mgc:v1:',
  /** Languages of the site, in the order they are offered (name = how the language calls itself). The first one is the fallback. */
  languages: [
    { code: 'es', name: 'Español' },
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'zh', name: '中文' },
    { code: 'hi', name: 'हिन्दी' },
  ],
  /**
   * Where an order can be placed: circles around the cafe and the school (centre from a map, radius in metres).
   * An empty list means the area is not set up yet and ordering is open from anywhere.
   * Example: { id: 'cafe', lat: -16.5, lon: -68.15, radiusM: 80 }.
   */
  orderArea: {
    zones: [] as { id: string; lat: number; lon: number; radiusM: number }[],
    /** How much a poor GPS reading may stretch a circle, in metres. */
    maxSlackM: 50,
    /** A position older than this (seconds) is read again before an order is placed. */
    maxAgeSec: 30,
    /** Give up waiting for the phone's position after this many seconds. */
    timeoutSec: 12,
  },
  /** Brakes against flooding the counter with orders from one phone (see core/menu/guard.ts). */
  orderLimits: { maxItems: 40, maxNoteChars: 200, cooldownSec: 45, perHour: 6 },
} as const;
