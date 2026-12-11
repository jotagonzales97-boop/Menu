import type { ModuleDef } from './types';

/**
 * Registry of site modules. To add one: create src/modules/<id>/index.ts with a
 * default-exported component and add a line here (see docs/ARCHITECTURE.md).
 * The architecture test fails if a folder under src/modules is not listed.
 */
export const modules: ModuleDef[] = [
  { id: 'menu', path: '/menu', load: () => import('@/modules/menu') },
];
