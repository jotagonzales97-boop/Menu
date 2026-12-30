import { directory } from '@/config/directory';
import { useEffect, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-400-italic.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import './brand.css';
import { LangSwitch } from './LangSwitch';
import { Lettering } from './Lettering';
import { useBar } from './useBar';

/** The headline font comes from the asset list, so it is registered here and not with a path in the CSS. */
const headline = new FontFace('MGS Headline', `url(${assets.site.headlineFont})`, { display: 'swap' });
document.fonts.add(headline);
void headline.load().catch(() => undefined);
/** The button pictures too are named here, from the asset list; how they are cut is in brand.css. */
const skins = document.createElement('style');
skins.textContent = `.hm .hm-btn--brand{border-image-source:url(${assets.buttons.red})}.hm .hm-btn--cafe{border-image-source:url(${assets.buttons.cafe})}.hm .hm-btn--ghost{border-image-source:url(${assets.buttons.white})}.hm .hm-btn--black,.hm .hm-nav__menu{border-image-source:url(${assets.buttons.black})}`;
document.head.append(skins);

/** A logo mark is a transparent picture used as a mask, so each place can paint it with a brand colour. */
export const Mark = ({ src, cls }: { src: string; cls: string }) => <span class={`hm-mark ${cls}`} style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }} role="img" aria-label={T.brand} />;

export const Title = ({ a, b }: { a: string; b: string }) => (
  <>
    {a} <em>{b}</em>
  </>
);

/** Names the browser tab while a page is open. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    const before = document.title;
    document.title = title;
    return () => {
      document.title = before;
    };
  }, [title]);
}

/** On a phone the links wait behind a button, so the first screen is the page and not a list of links. */
export function Header({ current, plain }: { current?: string; /** The logo without its mascot, who is out on the page. */ plain?: boolean }) {
  const [open, setOpen] = useState(false);
  useBar();
  const links = (items: readonly { label: string; href: string }[]) =>
    items.map((l) => (
      <a key={l.label} href={l.href} aria-current={l.href === current ? 'page' : undefined}>
        {l.label}
      </a>
    ));
  return (
    <header class="hm-header">
      <nav class={`hm-nav${open ? ' hm-nav--open' : ''}`} aria-label={T.nav.label} onClick={(e) => (e.target as Element).closest('a') && setOpen(false)}>
        <button type="button" class="hm-nav__menu" aria-expanded={open} aria-label={T.nav.menu} onClick={() => setOpen(!open)}>
          <i />
        </button>
        <div class="hm-nav__side">{links(T.nav.left)}</div>
        <a class="hm-nav__logo" href="/">
          {plain ? <Lettering cls="hm-lettering" /> : <Mark src={assets.site.logo} cls="hm-mark--logo" />}
        </a>
        <div class="hm-nav__side hm-nav__side--right">
          {links(T.nav.right)}
          <LangSwitch />
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  const f = T.footer;
  return (
    <footer class="hm-footer" id="contacto">
      <div class="hm-wrap hm-footer__cols">
        <div>
          <Mark src={assets.site.logo} cls="hm-mark--footer" />
          <p>{f.about}</p>
        </div>
        <div>
          <h4>{f.explore}</h4>
          {f.links.map((l) => (
            <a key={l.label} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
        <div>
          <h4>{f.find}</h4>
          {f.places.map((p) => (
            <address key={p.name}>
              <strong>{p.name}</strong>
              <a href={home.map + encodeURIComponent(p.query)} target="_blank" rel="noopener">
                {p.address}
              </a>
            </address>
          ))}
        </div>
      </div>
      {!directory.url && (
        <div class="hm-wrap hm-footer__demo">
          <h4>{f.demo.title}</h4>
          {(
            [
              ['/business#demo', f.demo.business],
              ['/admin#demo', f.demo.admin],
              ['/caja#demo', f.demo.till],
            ] as const
          ).map(([href, label]) => (
            // a full load: each panel fills itself on arriving, also from itself
            <a key={href} href={href} target="_self">
              {label}
            </a>
          ))}
        </div>
      )}
      <p class="hm-footer__rights">
        {f.rights} <a href="/admin">{f.team}</a>
      </p>
    </footer>
  );
}
