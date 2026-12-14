/**
 * The best supported language for a list of preferences (e.g. `navigator.languages`): the first one whose
 * primary subtag is supported, else the fallback.
 */
export function pickLanguage(preferred: readonly string[], supported: readonly string[], fallback: string): string {
  for (const tag of preferred) {
    const primary = tag.toLowerCase().split('-')[0] ?? '';
    if (supported.includes(primary)) return primary;
  }
  return fallback;
}
