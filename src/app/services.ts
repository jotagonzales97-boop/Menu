import { appConfig } from '@/config/app';
import { directory } from '@/config/directory';
import { parseEntries } from '@/core/listings/parse';
import type { Desk, Directory, Entry } from '@/core/listings/types';
import { parseMenuText, type MenuText } from '@/core/menu/localize';
import type { MenuSource } from '@/core/menu/source';
import { createDeviceDirectory } from '@/data/listings/device';
import { createServerDirectory } from '@/data/listings/server';
import { createStaticMenuSource } from '@/data/menu/static-source';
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
  /** Businesses and events: what the visitor sees and sends. */
  directory: Directory;
  /** The same, for the team. */
  desk: Desk;
  /** Made-up listings to show the page full. */
  samples(): Promise<Entry[]>;
}

/** Translations of the menu, one lazy file per language (Spanish is the menu file itself). */
const menuTexts: Record<string, () => Promise<{ default: unknown }>> = {
  en: () => import('@/content/i18n/en.json'),
  fr: () => import('@/content/i18n/fr.json'),
  zh: () => import('@/content/i18n/zh.json'),
  hi: () => import('@/content/i18n/hi.json'),
};

/** On the server once its address is set; until then, in this browser. */
const listings: Directory & Desk =
  directory.url && directory.key
    ? createServerDirectory({ url: directory.url, key: directory.key, bucket: directory.bucket, storage: localStorage, cacheKey: `${appConfig.storagePrefix}listings`, session: sessionStorage, sessionKey: `${appConfig.storagePrefix}desk`, seed: houses, fetch: (...a) => fetch(...a), now: Date.now })
    : createDeviceDirectory({ storage: localStorage, key: `${appConfig.storagePrefix}directory`, seed: houses });

export const services: Services = {
  directory: listings,
  desk: listings,
  samples: async () => parseEntries((await import('@/content/listing-samples.json')).default),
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
