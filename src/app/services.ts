import { appConfig } from '@/config/app';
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
}

export const services: Services = {
  menu: createStaticMenuSource({
    bundled: bundledMenu,
    remoteUrl: appConfig.remoteMenuUrl,
    storage: localStorage,
    storageKey: `${appConfig.storagePrefix}menu`,
  }),
};
