import { signal } from '@preact/signals';
import { appConfig } from '@/config/app';
import { modules } from './modules';
import type { ModuleDef } from './types';

/** Current pathname as a signal: components that read it re-render on navigation. */
export const pathname = signal(location.pathname);

export function navigate(to: string): void {
  if (to === pathname.value) return;
  history.pushState(null, '', to);
  pathname.value = to;
}

addEventListener('popstate', () => {
  pathname.value = location.pathname;
});

/** Module that owns a pathname ("/" maps to the default module). */
export function resolveModule(path: string): ModuleDef | undefined {
  if (path === '/') return modules.find((m) => m.id === appConfig.defaultModule);
  return modules.find((m) => path === m.path || path.startsWith(`${m.path}/`));
}
