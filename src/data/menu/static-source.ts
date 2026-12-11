import { parseMenu } from '@/core/menu/parse';
import type { MenuSource } from '@/core/menu/source';
import type { MenuData } from '@/core/menu/types';

export interface StaticSourceOptions {
  /** Menu shipped inside the build: zero requests to show something. */
  bundled: unknown;
  /** Optional remote menu.json. Empty string disables network entirely. */
  remoteUrl: string;
  /** Persistent key/value store (localStorage-like). */
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  storageKey: string;
  fetchFn?: typeof fetch;
}

/**
 * Offline-first menu: renders the newest of (stored copy, bundled copy) instantly,
 * then makes ONE conditional request in the background. Higher `version` wins.
 */
export function createStaticMenuSource(opts: StaticSourceOptions): MenuSource {
  const bundled = parseMenu(opts.bundled);

  const readStored = (): MenuData | null => {
    try {
      const text = opts.storage.getItem(opts.storageKey);
      return text ? parseMenu(JSON.parse(text)) : null;
    } catch {
      return null;
    }
  };

  const stored = readStored();
  let best = stored && stored.version > bundled.version ? stored : bundled;

  return {
    current: () => best,
    async refresh() {
      if (!opts.remoteUrl) return null;
      const doFetch = opts.fetchFn ?? fetch;
      try {
        const res = await doFetch(opts.remoteUrl, { cache: 'no-cache' });
        if (!res.ok) return null;
        const remote = parseMenu(await res.json());
        if (remote.version <= best.version) return null;
        best = remote;
        opts.storage.setItem(opts.storageKey, JSON.stringify(remote));
        return remote;
      } catch {
        return null; // offline: keep what we have
      }
    },
  };
}
