/* What the guide's searches and its kept list share. */

/** Lower case and without accents, so a search finds a word however it was typed. */
export const fold = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** The kept names as stored; anything unexpected reads as nothing kept. */
export function parseSaved(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? [...new Set(list.filter((n): n is string => typeof n === 'string'))] : [];
  } catch {
    return [];
  }
}
