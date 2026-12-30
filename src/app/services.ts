import { appConfig } from '@/config/app';
import { directory } from '@/config/directory';
import { catalogue, DEMO_CASHIER, DEMO_EVENT_IN_MS, offerSeed } from '@/config/shop';
import { emptyOffice, type Office } from '@/core/office/office';
import { createDeviceOffice } from '@/data/office/device';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { weather } from '@/config/weather';
import { cityNow } from '@/core/events/calendar';
import { parseEntries } from '@/core/listings/parse';
import type { Desk, Directory, Entry, Host, Rsvps } from '@/core/listings/types';
import { parseMenuText, type MenuText } from '@/core/menu/localize';
import type { MenuSource } from '@/core/menu/source';
import type { Weather } from '@/core/weather/forecast';
import { createDeviceDirectory } from '@/data/listings/device';
import { createServerDirectory } from '@/data/listings/server';
import { createStaticMenuSource } from '@/data/menu/static-source';
import { createWeather } from '@/data/weather/met';
import houses from '@/content/listings.json';
import bundledMenu from '@/content/menu.json';

/**
 * Composition root: the only place where contracts (core) meet implementations (data).
 * Modules receive services from here and never import from `data/` themselves.
 * Swapping the bundled menu for an API is a change in this file only.
 */
export interface Services {
  menu: MenuSource;
  /** The menu's words in a language other than the menu file's own (null = use the file as it is). */
  menuText(lang: string): Promise<MenuText | null>;
  /** Businesses and events: what the visitor sees and sends, and who is going. */
  directory: Directory & Rsvps;
  /** The same, for whoever publishes: their account and what is theirs. */
  host: Host;
  /** The same, for the team. */
  desk: Desk;
  /** Made-up listings to show the page full. */
  samples(): Promise<Entry[]>;
  /** The counter of the brand: its things, stock, sales, cashiers and offers. */
  office: Office;
  /** Walks into a panel with made-up things in it, so it can be seen without filling in anything. Test mode only. */
  demo(role: 'business' | 'admin' | 'till'): Promise<void>;
  /** The city's forecast. */
  weather: Weather;
}

/** Translations of the menu, one lazy file per language (Spanish is the menu file itself). */
const menuTexts: Record<string, () => Promise<{ default: unknown }>> = {
  en: () => import('@/content/i18n/en.json'),
  fr: () => import('@/content/i18n/fr.json'),
  zh: () => import('@/content/i18n/zh.json'),
  hi: () => import('@/content/i18n/hi.json'),
};

/** On the server once its address is set; until then, in this browser. */
const listings: Directory & Desk & Host & Rsvps =
  directory.url && directory.key
    ? createServerDirectory({ url: directory.url, key: directory.key, bucket: directory.bucket, storage: localStorage, cacheKey: `${appConfig.storagePrefix}listings`, session: sessionStorage, sessionKey: `${appConfig.storagePrefix}desk`, accountKey: `${appConfig.storagePrefix}host`, answersKey: `${appConfig.storagePrefix}answers`, seed: houses, fetch: (...a) => fetch(...a), now: Date.now })
    : createDeviceDirectory({ storage: localStorage, key: `${appConfig.storagePrefix}directory`, accountKey: `${appConfig.storagePrefix}host`, answersKey: `${appConfig.storagePrefix}answers`, countryCode: directory.countryCode, seed: houses });

const office = createDeviceOffice({ storage: localStorage, key: `${appConfig.storagePrefix}office`, seed: emptyOffice(catalogue, offerSeed) });
const samples = async () => parseEntries((await import('@/content/listing-samples.json')).default);

async function demo(role: 'business' | 'admin' | 'till'): Promise<void> {
  if (listings.mode !== 'device') return;
  const today = cityNow(Date.now(), CITY_UTC_OFFSET).today;
  const soon = cityNow(Date.now() + DEMO_EVENT_IN_MS, CITY_UTC_OFFSET).today;
  const have = new Set((await listings.all()).map((e) => e.listing.id));
  const own = parseEntries((await import('@/content/demo.json')).default).map((e) => (e.listing.kind === 'event' ? { ...e, listing: { ...e.listing, day: soon } } : e));
  for (const e of [...own, ...(role === 'admin' ? await samples() : [])]) if (!have.has(e.listing.id)) await listings.save(e);
  if (role === 'business') {
    await listings.enter({ name: own[0]!.contact.person, phone: own[0]!.contact.phone, business: own[0]!.listing.name });
    return;
  }
  const state = office.read();
  const held = state.reservations.some((r) => r.id === 'demo')
    ? state.reservations
    : [{ id: 'demo', product: 'cap', size: '', qty: 1, name: own[0]!.contact.person, phone: '70000000', at: today, status: 'waiting' as const }, ...state.reservations];
  office.write({ ...state, reservations: held, cashiers: [...new Set([...state.cashiers, DEMO_CASHIER])] });
}

export const services: Services = {
  demo,
  weather: createWeather({ url: weather.url, offset: CITY_UTC_OFFSET, wet: weather.wetMm, ttlMs: weather.ttlMs, storage: localStorage, key: `${appConfig.storagePrefix}weather`, fetch: (...a) => fetch(...a), now: Date.now }),
  directory: listings,
  office,
  host: listings,
  desk: listings,
  samples,
  menu: createStaticMenuSource({
    bundled: bundledMenu,
    remoteUrl: appConfig.remoteMenuUrl,
    storage: localStorage,
    storageKey: `${appConfig.storagePrefix}menu`,
  }),
  menuText: async (lang) => {
    const load = menuTexts[lang];
    if (!load) return null;
    try {
      return parseMenuText((await load()).default);
    } catch {
      return null;
    }
  },
};
