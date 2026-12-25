import type { ModuleDef } from './types';

/**
 * Registry of site modules. To add one: create src/modules/<id>/index.ts with a
 * default-exported component and add a line here (see docs/ARCHITECTURE.md).
 * The architecture test fails if a folder under src/modules is not listed.
 */
export const modules: ModuleDef[] = [
  { id: 'admin', path: '/admin', load: () => import('@/modules/admin') },
  { id: 'cafe', path: '/cafe', load: () => import('@/modules/cafe') },
  { id: 'explore', path: '/explore', load: () => import('@/modules/explore'), ahead: true },
  { id: 'guide', path: '/guide', load: () => import('@/modules/guide'), ahead: true },
  { id: 'home', path: '/home', load: () => import('@/modules/home'), ahead: true },
  { id: 'join', path: '/join', load: () => import('@/modules/join') },
  { id: 'lodging', path: '/lodging', load: () => import('@/modules/lodging') },
  { id: 'menu', path: '/menu', load: () => import('@/modules/menu') },
  { id: 'school', path: '/school', load: () => import('@/modules/school') },
];
