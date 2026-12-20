import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';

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

export function Cocina() {
  const s = T.food;
  return (
    <Page title={T.titles.cocina}>
      <section class="hm-section hm-section--dark">
        <header class="hm-wrap gd-head">
          <div>
            <p class="hm-kicker">{s.kicker}</p>
            <h1 class="hm-title hm-title--stack">
              <Title a={s.title} b={s.accent} />
            </h1>
          </div>
          <p class="hm-text">{s.text}</p>
        </header>
        <div class="hm-wrap gd-food">
          <figure class="gd-food__cafe">
            <img src={assets.guide.window} alt={s.photo} />
            <figcaption>
              <small>{s.cafe.kicker}</small>
              <strong>{s.cafe.name}</strong>
              <span>{s.cafe.hours}</span>
              <a class="hm-btn hm-btn--brand" href="/menu">
                {s.cafe.link}
              </a>
            </figcaption>
          </figure>
          <div>
            {s.dishes.map((d) => (
              <article class={`gd-dish${d.tone ? ` gd-dish--${d.tone}` : ''}`} key={d.name}>
                <h3>{d.name}</h3>
                <span>{d.tag}</span>
                <p>{d.text}</p>
              </article>
            ))}
            <aside class="gd-ingredient">
              <small>{s.ingredient.kicker}</small>
              <h3>{s.ingredient.name}</h3>
              <p>{s.ingredient.text}</p>
            </aside>
          </div>
        </div>
      </section>
    </Page>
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
