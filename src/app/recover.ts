import { appConfig } from '@/config/app';

/**
 * A page that was open while a new version went up asks for files that are gone. Loading the site again brings the new
 * ones; when that was just tried, it is something else (no internet) and the caller has to say so. The offline worker
 * writes the same mark (vite.config.ts).
 */
export function reloadOnce(): boolean {
  if (!navigator.onLine) return false;
  try {
    const last = Number(sessionStorage.getItem(appConfig.reload.key));
    if (Date.now() - last < appConfig.reload.restMs) return false;
    sessionStorage.setItem(appConfig.reload.key, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}
