import { assets } from '@/config/assets';
import { pathname } from './router';

/**
 * Keeps for a day without internet what this visitor has used. The worker (vite.config.ts) stores the light part of the
 * whole site by itself; the heavy files, only of what was opened: those already here and, with the menu, all of its own.
 */
export async function keepSeen(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  await sw.ready;
  if (!sw.controller) await new Promise((done) => sw.addEventListener('controllerchange', done, { once: true }));
  const files = new Set(performance.getEntriesByType('resource').map((r) => r.name));
  if (pathname.value.startsWith('/menu')) {
    const { brand, payment, gate, product, stage } = assets;
    for (const url of [brand, payment, gate, stage, product.photos].flatMap((group) => Object.values(group))) files.add(new URL(url, location.href).href);
  }
  // one at a time: whatever the visitor does next goes first
  for (const url of files) if (url.startsWith(location.origin)) await fetch(url).catch(() => undefined);
}
