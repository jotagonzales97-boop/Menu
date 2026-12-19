import { assets } from '@/config/assets';
import { site as T } from '@/config/strings/site';
import { Footer, Header, Mark, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Intro } from './intro/Intro';
import './home.css';

type Photo = Exclude<keyof typeof assets.site, 'headlineFont'>;

function Hero() {
  const h = T.hero;
  return (
    <section class="hm-hero">
      <div class="hm-wrap">
        <p class="hm-hero__kicker">{h.kicker}</p>
        <h1 class="hm-hero__title">
          {h.title}
          <em>{h.accent}</em>
        </h1>
        <p class="hm-hero__lead">{h.lead}</p>
        <div class="hm-actions">
          <a class="hm-btn hm-btn--brand" href="/lodging">
            {h.primary}
          </a>
          <a class="hm-btn hm-btn--ghost" href="#atracciones">
            {h.secondary}
          </a>
        </div>
        <dl class="hm-facts">
          {h.facts.map((f) => (
            <div key={f.label}>
              <dt>{f.value}</dt>
              <dd>{f.label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <aside class="hm-badge">
        <span>
          <strong>{h.badge.place}</strong>
          <small>{h.badge.note}</small>
        </span>
        <Mark src={assets.site.isotype} cls="hm-mark--badge" />
      </aside>
    </section>
  );
}

function Ribbon() {
  // the list twice: the strip slides half its width and starts over without a seam
  return (
    <div class="hm-ribbon">
      <ul>
        {[...T.ribbon, ...T.ribbon].map((r, i) => (
          <li key={i} aria-hidden={i >= T.ribbon.length}>
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Inn() {
  const s = T.inn;
  return (
    <section class="hm-section hm-section--light" id="hospedaje">
      <div class="hm-wrap hm-inn">
        <span class="hm-index" aria-hidden="true">
          {s.index}
        </span>
        <figure class="hm-inn__photo">
          <img src={assets.site.room} alt={s.photo} loading="lazy" />
          <figcaption>
            <small>{s.from}</small>
            <strong>{s.price}</strong> {s.unit}
          </figcaption>
        </figure>
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <ul class="hm-tags">
            {s.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div class="hm-actions">
            <a class="hm-btn hm-btn--brand" href="/lodging">
              {s.primary}
            </a>
            <a class="hm-btn hm-btn--black" href="#contacto">
              {s.secondary}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Sights() {
  const s = T.sights;
  return (
    <section class="hm-section hm-section--dark" id="atracciones">
      <div class="hm-wrap">
        <span class="hm-index" aria-hidden="true">
          {s.index}
        </span>
        <header class="hm-center">
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
        </header>
        <div class="hm-grid hm-grid--3">
          {s.items.map((c) => (
            <article class="hm-card" key={c.name}>
              <div class="hm-card__photo">
                <img src={assets.site[c.photo satisfies Photo]} alt={c.name} loading="lazy" />
                <span>{c.tag}</span>
              </div>
              <div class="hm-card__body">
                <h3>{c.name}</h3>
                <p>{c.text}</p>
                <span class="hm-card__link">{s.explore}</span>
              </div>
            </article>
          ))}
        </div>
        <p class="hm-center">
          <a class="hm-btn hm-btn--ghost" href="#atracciones">
            {s.guide}
          </a>
        </p>
      </div>
    </section>
  );
}

function Reviews() {
  const s = T.reviews;
  return (
    <section class="hm-section hm-section--light hm-reviews">
      <span class="hm-watermark" aria-hidden="true">
        {s.watermark}
      </span>
      <div class="hm-wrap">
        <span class="hm-index" aria-hidden="true">
          {s.index}
        </span>
        <header class="hm-reviews__head">
          <div>
            <p class="hm-kicker hm-kicker--muted">{s.kicker}</p>
            <h2 class="hm-title hm-title--stack">
              <Title a={s.title} b={s.accent} />
            </h2>
          </div>
          <dl class="hm-facts hm-facts--small">
            {s.stats.map((f) => (
              <div key={f.label}>
                <dt>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </header>
      </div>
      <div class="hm-strip">
        {s.items.map((r) => (
          <figure class="hm-review" key={r.author}>
            <div class="hm-review__top">
              <span class="hm-review__stars">{s.stars}</span>
              <span class="hm-review__place">{r.place}</span>
            </div>
            <blockquote>{r.text}</blockquote>
            <figcaption>
              <strong>{r.author}</strong>
              <small>{s.source}</small>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function More() {
  const s = T.more;
  return (
    <>
      <section class="hm-section hm-section--dark" id="experiencias">
        <div class="hm-wrap">
          <header class="hm-split">
            <div>
              <p class="hm-kicker">{s.kicker}</p>
              <h2 class="hm-title hm-title--stack">
                <Title a={s.title} b={s.accent} />
              </h2>
            </div>
            <p class="hm-text">{s.text}</p>
          </header>
          <div class="hm-grid hm-grid--2">
            {s.items.map((c) => (
              <article class="hm-card hm-card--wide" key={c.name}>
                <div class="hm-card__photo">
                  <img src={assets.site[c.photo satisfies Photo]} alt={c.name} loading="lazy" />
                </div>
                <div class="hm-card__body">
                  <p class="hm-kicker">{c.kicker}</p>
                  <h3>{c.name}</h3>
                  <p>{c.text}</p>
                  <a class="hm-card__link hm-card__link--plain" href={c.href}>
                    {c.link}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <img class="hm-street" src={assets.site.street} alt={s.street} loading="lazy" />
    </>
  );
}

/**
 * Home page of the brand: the current site rebuilt (header, hero, lodging, sights, reviews, school and coffee shop,
 * footer) with the colours and type of the brand manual. the coffee link leads to the menu.
 */
export function HomeModule() {
  usePageTitle(T.title);

  return (
    <div class="hm">
      <Intro />
      <Header />
      <main>
        <Hero />
        <Ribbon />
        <dl class="hm-numbers">
          {T.numbers.map((n) => (
            <div key={n.label}>
              <dt>{n.value}</dt>
              <dd>{n.label}</dd>
            </div>
          ))}
        </dl>
        <Inn />
        <Sights />
        <Reviews />
        <More />
      </main>
      <Footer />
    </div>
  );
}
