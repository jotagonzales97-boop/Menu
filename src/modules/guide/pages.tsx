import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Plates } from './Plates';

function Page({ title, children }: { title: string; children: ComponentChildren }) {
  usePageTitle(title);
  return (
    <div class="hm gd">
      <Header />
      <main>
        {/* a white band under the header, which is written in black */}
        <div class="gd-back">
          <p class="hm-wrap">
            <a href="/#guia">
              {'\u2190'} {T.back}
            </a>
          </p>
        </div>
        {children}
      </main>
      <Footer />
    </div>
  );
}

export function Carta() {
  const s = T.letter;
  return (
    <Page title={T.titles.carta}>
      <section class="hm-section gd-letter">
        <div class="hm-wrap">
          <p class="hm-kicker">{s.kicker}</p>
          <h1 class="hm-title">{s.title}</h1>
          <p class="gd-letter__text">{s.text}</p>
          <p class="gd-letter__sign">
            <strong>{s.sign}</strong>
            <small>{s.note}</small>
          </p>
        </div>
      </section>
    </Page>
  );
}

/** The food: one sheet of a menu that fills the screen, with only the way out and the way to the cafe's menu. */
export function Cocina() {
  const s = T.food;
  usePageTitle(T.titles.cocina);
  return (
    <main class="hm gd gd-carte">
      <a class="hm-btn hm-btn--black gd-carte__out" href="/#guia">
        {s.exit}
      </a>
      <div class="gd-carte__sheet" style={{ backgroundImage: `url(${assets.menuSheet})` }}>
        {/* what does not fit scrolls inside the sheet; its woven frame stays */}
        <div class="gd-carte__scroll">
          <p class="hm-kicker">{s.kicker}</p>
          <h1 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h1>
          <p class="gd-carte__intro">{s.text}</p>
          <Plates />
          {/* after the last dish, the cafe's own invitation */}
          <aside class="gd-carte__invite">
            <h2>{s.invite.title}</h2>
            <p>{s.invite.text}</p>
            <a class="hm-btn hm-btn--brand" href="/menu">
              {s.invite.button}
            </a>
          </aside>
        </div>
      </div>
      <a class="hm-btn hm-btn--brand" href="/menu">
        {s.menu}
      </a>
    </main>
  );
}

export function Cronicas() {
  const s = T.blog;
  const f = s.featured;
  return (
    <Page title={T.titles.cronicas}>
      <section class="hm-section hm-section--light">
        <header class="hm-wrap gd-head">
          <div>
            <p class="hm-kicker">{s.kicker}</p>
            <h1 class="hm-title hm-title--stack">
              <Title a={s.title} b={s.accent} />
            </h1>
          </div>
          <p class="hm-text">{s.text}</p>
        </header>
        <article class="hm-wrap gd-cover">
          <img src={assets.guide[f.photo]} alt="" />
          <div>
            <small>{f.kind}</small>
            <h2>{f.name}</h2>
            <p>{f.text}</p>
          </div>
        </article>
        <ul class="hm-wrap gd-posts">
          {s.posts.map((p) => {
            const inside = (
              <>
                <img src={assets.guide[p.photo]} alt="" loading="lazy" />
                <span>
                  <small>{p.kind}</small>
                  <strong>{p.name}</strong>
                  <span>{p.text}</span>
                  <b>{p.href ? '\u2192' : s.soon}</b>
                </span>
              </>
            );
            // a page that is not written yet is listed, but does not pretend to be a link
            return <li key={p.name}>{p.href ? <a href={p.href}>{inside}</a> : <div>{inside}</div>}</li>;
          })}
        </ul>
      </section>
    </Page>
  );
}
