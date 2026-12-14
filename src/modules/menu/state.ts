import { signal } from '@preact/signals';
import { services } from '@/app/services';
import { appConfig } from '@/config/app';
import { loadStrings, useStrings } from '@/config/strings';
import { pickLanguage } from '@/core/language';
import { localizeMenu, type MenuText } from '@/core/menu/localize';
import type { Access } from '@/core/geo';

/** The menu as the file says it (in its own language) and the words of the language shown. */
let source = services.menu.current();
let text: MenuText | null = null;

/** Menu shown right now, in the chosen language. Starts instant (cached/bundled), may upgrade once. */
export const menu = signal(source);

/** The language on screen (null until the first one has loaded). Changing it rebuilds the 3D table. */
export const lang = signal<string | null>(null);

/** Whether this visitor can place orders (decided by their position when they entered). */
export const access = signal<Access>('allowed');

const langKey = `${appConfig.storagePrefix}lang`;
const codes: readonly string[] = appConfig.languages.map((l) => l.code);
const fallback = codes[0] ?? 'es';

/** The language to start with: the one chosen last time, else the browser's. */
export function startLanguage(): string {
  try {
    const saved = localStorage.getItem(langKey);
    if (saved && codes.includes(saved)) return saved;
  } catch {
    /* private mode: no memory */
  }
  return pickLanguage(navigator.languages ?? [navigator.language], codes, fallback);
}

/** Loads a language (its strings and the menu's words), then switches the whole screen to it. */
export async function chooseLanguage(code: string): Promise<void> {
  const load = loadStrings[code] ?? loadStrings[fallback];
  if (!load) return;
  const [strings, words] = await Promise.all([load(), services.menuText(code)]);
  useStrings(strings);
  text = words;
  menu.value = localizeMenu(source, text);
  document.documentElement.lang = strings.locale;
  try {
    localStorage.setItem(langKey, code);
  } catch {
    /* private mode: no memory */
  }
  lang.value = code;
}

let refreshed = false;

/** One background refresh per visit; the UI updates itself if a newer menu arrives. */
export function refreshMenuOnce(): void {
  if (refreshed) return;
  refreshed = true;
  void services.menu.refresh().then((next) => {
    if (next) {
      source = next;
      menu.value = localizeMenu(source, text);
    }
  });
}
