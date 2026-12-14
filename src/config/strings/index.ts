import { es, type Strings } from './es';

/** Active language. Starts in Spanish; `useStrings` swaps it (importers see the new value: it is a live binding). */
export let S: Strings = es;

export function useStrings(next: Strings): void {
  S = next;
}

/** Loads the text of a language on demand, so the first screen only carries Spanish. */
export const loadStrings: Record<string, () => Promise<Strings>> = {
  es: async () => es,
  en: async () => (await import('./en')).en,
  fr: async () => (await import('./fr')).fr,
  zh: async () => (await import('./zh')).zh,
  hi: async () => (await import('./hi')).hi,
};

export type { Strings };
