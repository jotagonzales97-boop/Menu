import type { Theme } from './tokens';

const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * Turns the tokens into one `:root { --group-name: value }` block.
 * Used at BUILD time (vite.config.ts inlines it in index.html, so the first paint
 * already has the theme and no JS runs for styling). It can also be called at
 * runtime to switch themes, e.g. a dark mode or a per-module look.
 */
export function themeToCss(theme: Theme): string {
  const lines: string[] = [];
  for (const [group, values] of Object.entries(theme)) {
    for (const [key, value] of Object.entries(values)) {
      lines.push(`--${kebab(group)}-${kebab(key)}:${value}`);
    }
  }
  return `:root{${lines.join(';')}}`;
}
