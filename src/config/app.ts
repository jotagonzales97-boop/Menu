/** Site-wide switches. Add a module id here to turn it on. */
export const appConfig = {
  /** Module shown at "/". */
  defaultModule: 'menu',
  /** Optional URL of a remote menu.json (one cached request). Empty = bundled only. */
  remoteMenuUrl: import.meta.env.VITE_MENU_URL ?? '',
  /** localStorage key prefix; bump the version when a stored shape changes. */
  storagePrefix: 'mgc:v1:',
} as const;
