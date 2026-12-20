/* The swipe deck of the city guide: which cards are still to be seen, and what was kept. */

export interface Card {
  name: string;
  kind: string;
  text: string;
  /** Ids of the categories it belongs to. */
  in: readonly string[];
}

/** Lower case and without accents, so a search finds a word however it was typed. */
export const fold = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** The cards left: of the chosen category (or `all`), matching the search, and not yet decided. */
export function remaining<T extends Card>(cards: readonly T[], category: string, query: string, seen: readonly string[]): T[] {
  const q = fold(query);
  return cards.filter((c) => !seen.includes(c.name) && (category === 'all' || c.in.includes(category)) && (!q || fold(`${c.name} ${c.kind} ${c.text}`).includes(q)));
}

/** The kept names as stored; anything unexpected reads as nothing kept. */
export function parseSaved(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? [...new Set(list.filter((n): n is string => typeof n === 'string'))] : [];
  } catch {
    return [];
  }
}
