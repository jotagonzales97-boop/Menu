import type { ModuleDef } from './types';

/**
 * Registry of site modules. To add one: create src/modules/<id>/index.ts with a
 * default-exported component and add a line here (see docs/ARCHITECTURE.md).
 * The architecture test fails if a folder under src/modules is not listed.
 */
export const modules: ModuleDef[] = [
  { id: 'admin', path: '/admin', load: () => import('@/modules/admin') },
  { id: 'business', path: '/business', load: () => import('@/modules/business') },
  { id: 'cafe', path: '/cafe', load: () => import('@/modules/cafe') },
  { id: 'guide', path: '/guide', load: () => import('@/modules/guide'), ahead: true },
  { id: 'home', path: '/home', load: () => import('@/modules/home'), ahead: true },
  { id: 'join', path: '/join', load: () => import('@/modules/join') },
  { id: 'lodging', path: '/lodging', load: () => import('@/modules/lodging') },
  { id: 'menu', path: '/menu', load: () => import('@/modules/menu') },
  { id: 'school', path: '/school', load: () => import('@/modules/school') },
  { id: 'shop', path: '/tienda', load: () => import('@/modules/shop') },
  { id: 'till', path: '/caja', load: () => import('@/modules/till') },
];
