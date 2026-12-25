/** The visitor's own route: the names kept here and in the deck of the guide, in one list on this device. */
import { signal } from '@preact/signals';
import { guide } from '@/config/guide';
import { parseSaved } from '@/core/guide/deck';

const read = (): string[] => {
  try {
    return parseSaved(localStorage.getItem(guide.savedKey));
  } catch {
    return [];
  }
};

export const route = signal<string[]>(read());

/** The deck writes to the same place: read again on entering a page. */
export const refreshRoute = (): void => void (route.value = read());

export function setRoute(names: string[]): void {
  route.value = names;
  try {
    localStorage.setItem(guide.savedKey, JSON.stringify(names));
  } catch {
    // private browsing: it lasts as long as the page
  }
}

export const toggleStop = (name: string): void => setRoute(route.value.includes(name) ? route.value.filter((n) => n !== name) : [...route.value, name]);
