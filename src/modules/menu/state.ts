import { signal } from '@preact/signals';
import { services } from '@/app/services';

/** Menu shown right now. Starts instant (cached/bundled), may upgrade once. */
export const menu = signal(services.menu.current());

let refreshed = false;

/** One background refresh per visit; the UI updates itself if a newer menu arrives. */
export function refreshMenuOnce(): void {
  if (refreshed) return;
  refreshed = true;
  void services.menu.refresh().then((next) => {
    if (next) menu.value = next;
  });
}
