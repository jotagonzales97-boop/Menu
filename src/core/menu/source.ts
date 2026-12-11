import type { MenuData } from './types';

/**
 * Where the menu comes from. The UI only knows this contract, so the bundled
 * file can later become an API or CMS without touching any component.
 */
export interface MenuSource {
  /** Instant, no I/O: best known menu (cached copy or bundled). Never a spinner. */
  current(): MenuData;
  /** At most one network request. Resolves a NEWER menu, or null if nothing changed. */
  refresh(): Promise<MenuData | null>;
}
