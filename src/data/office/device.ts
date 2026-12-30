import { parseOffice, type Office, type OfficeState } from '@/core/office/office';

/** The counter kept in this browser, until there is a server. */
export function createDeviceOffice({ storage, key, seed }: { storage: Pick<Storage, 'getItem' | 'setItem'>; key: string; seed: OfficeState }): Office {
  return {
    read() {
      try {
        return parseOffice(JSON.parse(storage.getItem(key) ?? 'null'), seed);
      } catch {
        return parseOffice(null, seed);
      }
    },
    write: (state) => storage.setItem(key, JSON.stringify(state)),
  };
}
