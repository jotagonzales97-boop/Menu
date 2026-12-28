import { signal } from '@preact/signals';
import { appConfig } from '@/config/app';
import { modules } from './modules';
import type { ModuleDef } from './types';

/** Current pathname as a signal: components that read it re-render on navigation. */
export const pathname = signal(arrive(location.pathname));

/** An address that moved is rewritten in the bar too, so nobody saves or shares the old one. */
function arrive(path: string): string {
  const to = appConfig.moved[path.replace(/(.)\/$/, '$1')];
  if (!to) return path;
  history.replaceState(null, '', to);
  return new URL(to, location.href).pathname;
}

export function navigate(to: string): void {
  if (to === pathname.value) return;
  history.pushState(null, '', to);
  pathname.value = arrive(to);
}

/** Brings the #anchor of the address into view once its page has drawn it; without one, the top. */
function reveal(hash: string, tries = 60): void {
  if (!hash) return scrollTo(0, 0);
  const el = document.getElementById(hash.slice(1));
  if (el) el.scrollIntoView();
  // a timer and not a frame: a tab opened behind the others draws no frames
  else if (tries > 0) setTimeout(reveal, 30, hash, tries - 1);
}

/**
 * Links between the brand pages change the page without loading the site again (the intro plays on entering,
 * not on every move inside). The menu keeps loading from scratch, as it always has.
 */
addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.getAttribute('target')) return;
  const url = new URL(a.getAttribute('href')!, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith('/menu') || pathname.value.startsWith('/menu')) return;
  e.preventDefault();
  const hashed = url.hash !== location.hash;
  if (url.pathname + url.hash !== location.pathname + location.hash) history.pushState(null, '', url.pathname + url.hash);
  // pushState says nothing: what listens to the #part of the address is told here
  if (hashed) dispatchEvent(new Event('hashchange'));
  pathname.value = arrive(url.pathname);
  reveal(url.hash);
});

/** About to be pressed: the page behind a link starts loading before the finger is lifted. */
const hint = (e: Event): void => {
  const a = (e.target as Element).closest?.('a[href]');
  if (!a || pathname.value.startsWith('/menu')) return;
  const url = new URL(a.getAttribute('href')!, location.href);
  if (url.origin === location.origin && !url.pathname.startsWith('/menu')) warm(resolveModule(appConfig.moved[url.pathname] ? '/' : url.pathname));
};
addEventListener('pointerover', hint, { passive: true });
addEventListener('touchstart', hint, { passive: true });
addEventListener('focusin', hint);

/** Fetches a page without showing it. If it fails nothing happens: it is asked for again when it is opened. */
export const warm = (mod?: ModuleDef): void => void mod?.load().catch(() => undefined);

// an address that asks for a part of the page: it is shown once it is drawn
if (location.hash) reveal(location.hash, 600);

addEventListener('popstate', () => {
  pathname.value = arrive(location.pathname);
});

/** Module that owns a pathname ("/" maps to the default module). */
export function resolveModule(path: string): ModuleDef | undefined {
  if (path === '/') return modules.find((m) => m.id === appConfig.defaultModule);
  return modules.find((m) => path === m.path || path.startsWith(`${m.path}/`));
}
