import { chooseLang, SITE_LANGS, siteLang } from '@/config/language';

/** ES | EN. The page is loaded again in the other language. */
export function LangSwitch() {
  const now = siteLang();
  return (
    <span class="hm-lang">
      {SITE_LANGS.map((lang) => (
        <button key={lang} type="button" lang={lang} aria-pressed={lang === now} onClick={() => lang !== now && chooseLang(lang)}>
          {lang.toUpperCase()}
        </button>
      ))}
    </span>
  );
}
