/* The language of the site (not of the digital menu, which has its own): the visitor's choice, else the browser's. */
export type SiteLang = 'es' | 'en';
export const SITE_LANGS: readonly SiteLang[] = ['es', 'en'];
const KEY = 'megusta.site.lang';

export function siteLang(): SiteLang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'es' || saved === 'en') return saved;
    return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
  } catch {
    return 'es';
  }
}

export function chooseLang(lang: SiteLang): void {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    return;
  }
  location.reload();
}
