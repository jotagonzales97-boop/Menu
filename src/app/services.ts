import { appConfig } from '@/config/app';
import { parseMenuText, type MenuText } from '@/core/menu/localize';
import type { MenuSource } from '@/core/menu/source';
import { createStaticMenuSource } from '@/data/menu/static-source';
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
}

/** Translations of the menu, one lazy file per language (Spanish is the menu file itself). */
const menuTexts: Record<string, () => Promise<{ default: unknown }>> = {
  en: () => import('@/content/i18n/en.json'),
  fr: () => import('@/content/i18n/fr.json'),
  zh: () => import('@/content/i18n/zh.json'),
  hi: () => import('@/content/i18n/hi.json'),
};

export const services: Services = {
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
