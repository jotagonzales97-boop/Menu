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
