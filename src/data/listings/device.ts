import { parseEntries, parseListing } from '@/core/listings/parse';
import type { Desk, Directory, Entry, Listing } from '@/core/listings/types';

interface Options {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  key: string;
  /** What there is before anything is added: the houses of the brand. */
  seed: unknown[];
}

const empty = { person: '', phone: '', wants: 'free' } as const;

/**
 * The directory kept in this browser, for as long as there is no server: everything works (sending, approving,
 * ranking, counting), but only on this device.
 */
export function createDeviceDirectory({ storage, key, seed }: Options): Directory & Desk {
  const read = (): Entry[] => {
    let raw: unknown = null;
    try {
      raw = JSON.parse(storage.getItem(key) ?? 'null');
    } catch {
      // unreadable: start again from the seed
    }
    if (Array.isArray(raw)) return parseEntries(raw);
    return seed.map(parseListing).filter((l): l is Listing => l !== null).map((listing) => ({ listing, contact: { ...empty }, views: 0, clicks: 0 }));
  };
  const write = (entries: Entry[]) => storage.setItem(key, JSON.stringify(entries));

  return {
    mode: 'device',
    live: async () => read().map((e) => e.listing).filter((l) => l.status === 'live'),
    submit: async (listing, contact) => write([{ listing: { ...listing, status: 'pending', plan: 'free', planUntil: '', boost: 0, stars: 0 }, contact, views: 0, clicks: 0 }, ...read()]),
    track(id, what) {
      try {
        write(read().map((e) => (e.listing.id === id ? { ...e, [what]: e[what] + 1 } : e)));
      } catch {
        // a full storage must not get in the visitor's way
      }
    },
    locked: () => false,
    signIn: async () => true,
    signOut: () => undefined,
    all: async () => read(),
    async save(entry) {
      const entries = read();
      const at = entries.findIndex((e) => e.listing.id === entry.listing.id);
      if (at < 0) entries.unshift(entry);
      else entries[at] = entry;
      write(entries);
    },
    remove: async (id) => write(read().filter((e) => e.listing.id !== id)),
  };
}
