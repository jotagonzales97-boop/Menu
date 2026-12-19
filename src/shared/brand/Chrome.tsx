import { useEffect } from 'preact/hooks';
import { assets } from '@/config/assets';
import { site as T } from '@/config/strings/site';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-400-italic.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import './brand.css';

/** The headline font comes from the asset list, so it is registered here and not with a path in the CSS. */
const headline = new FontFace('MGS Headline', `url(${assets.site.headlineFont})`, { display: 'swap' });
document.fonts.add(headline);
void headline.load().catch(() => undefined);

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

export function Header({ current }: { current?: string }) {
  const links = (items: readonly { label: string; href: string }[]) =>
    items.map((l) => (
      <a key={l.label} href={l.href} aria-current={l.href === current ? 'page' : undefined}>
        {l.label}
      </a>
    ));
  return (
    <header class="hm-header">
      <nav class="hm-nav" aria-label={T.nav.label}>
        <div class="hm-nav__side">{links(T.nav.left)}</div>
        <a class="hm-nav__logo" href="/">
          <Mark src={assets.site.logo} cls="hm-mark--logo" />
        </a>
        <div class="hm-nav__side hm-nav__side--right">{links(T.nav.right)}</div>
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
              <span>{p.address}</span>
            </address>
          ))}
        </div>
      </div>
      <p class="hm-footer__rights">{f.rights}</p>
    </footer>
  );
}
