import type { ComponentType } from 'preact';

/** A feature of the site (menu, cafe system, school, hub...). */
export interface ModuleDef {
  /** Unique id, also the folder name under src/modules. */
  id: string;
  /** URL prefix, e.g. "/menu". */
  path: string;
  /** Lazy chunk: a module costs nothing until its route is visited. */
  load: () => Promise<{ default: ComponentType }>;
  /** Often the next page: fetched quietly while the visitor looks at the first one. */
  ahead?: true;
}
