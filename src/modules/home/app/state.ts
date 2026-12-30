/* Which part of the app is open. It is the #part of the address, so "back" closes it and a link can open it. */
import { signal } from '@preact/signals';

export const TABS = ['descubrir', 'viaje', 'hoy'] as const;
export type Tab = (typeof TABS)[number];

const read = (): Tab | null => {
  const at = location.hash.slice(1);
  return at === 'plan' ? 'viaje' : at === 'comer' ? 'descubrir' : (TABS.find((t) => t === at) ?? null);
};

export const tab = signal<Tab | null>(read());
const sync = () => (tab.value = read());
addEventListener('hashchange', sync);
addEventListener('popstate', sync);

/** Somebody kept a place from the home page and has not signed in: the app asks as it opens. */
export const asking = signal(false);

export function enterApp(signedIn: boolean): void {
  if (!signedIn) asking.value = true;
  if (!tab.value) openApp('descubrir');
}

export function openApp(to: Tab): void {
  history.pushState({ app: true }, '', `#${to}`);
  sync();
}

export function showTab(to: Tab): void {
  history.replaceState(history.state, '', `#${to}`);
  sync();
}

export function closeApp(): void {
  if ((history.state as { app?: boolean } | null)?.app) return history.back();
  history.replaceState(null, '', location.pathname);
  sync();
}
