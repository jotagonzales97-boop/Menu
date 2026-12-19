import { assets } from '@/config/assets';
import { site as T } from '@/config/strings/site';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Relief } from '@/shared/brand/Relief';
import { useState } from 'preact/hooks';
import { Intro } from './intro/Intro';
import { Reel } from './Reel';
import { Runner } from './Runner';
import { Sleeper } from './Sleeper';
import './home.css';

type Photo = Exclude<keyof typeof assets.site, 'headlineFont'>;

/** What the place is, one button, and beside it the mascot running in front of views of the city. */
function Hero({ entered }: { entered: boolean }) {
  const h = T.hero;
  return (
    <section class="hm-hero">
      <div class="hm-wrap hm-hero__cols">
        <div>
          <p class="hm-kicker">{h.kicker}</p>
          <h1 class="hm-hero__title">
            {h.title} <em>{h.accent}</em>
          </h1>
          <p class="hm-hero__lead">{h.lead}</p>
          <div class="hm-actions">
            <a class="hm-btn hm-btn--brand" href="/lodging">
              {h.primary}
            </a>
            <a class="hm-btn hm-btn--ghost" href="/menu">
              {h.secondary}
            </a>
          </div>
        </div>
        <div class="hm-stage" aria-hidden="true">
          {entered && <Reel />}
        </div>
      </div>
    </section>
  );
}

/** The figures that matter, big and in relief on a thick white slab. */
function Facts() {
  const s = T.facts;
  return (
    <section class="hm-proof" aria-label={s.label}>
      <dl class="hm-wrap hm-proof__slab">
        {s.items.map((f) => (
          <div key={f.label} tabIndex={0}>
            <dt>
              <span class="hm-sr">
                {f.value} {f.unit}
              </span>
              <Relief text={f.value} cls="hm-relief" />
              {f.unit && <Relief text={f.unit} cls={`hm-relief hm-relief--unit${f.unit.startsWith('\u2605') ? ' hm-relief--stars' : ''}`} last={f.unit.startsWith('\u2605') ? f.score % 1 : 1} />}
            </dt>
            <dd>{f.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A box with something tucked inside: it peeks out, and comes up when pointed at or touched. */
function Perk({ picture, name, note }: (typeof T.inn.perks)[number]) {
  const [up, setUp] = useState(false);
  return (
    <li>
      <button type="button" class={`hm-perk${up ? ' is-up' : ''}`} aria-pressed={up} onClick={() => setUp(!up)} onBlur={() => setUp(false)}>
        <span class="hm-perk__art">
          <img src={assets.inn[picture]} alt="" loading="lazy" />
        </span>
        <span class="hm-perk__text">
          <strong>{name}</strong>
          <small>{note}</small>
        </span>
      </button>
    </li>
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
        <div class="hm-inn__scene">
          <img class="hm-inn__photo" src={assets.site.room} alt={s.photo} loading="lazy" />
          <Sleeper />
        </div>
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <div class="hm-actions hm-inn__actions">
            <a class="hm-btn hm-btn--brand" href="/lodging">
              {s.primary}
            </a>
            <a class="hm-btn hm-btn--black" href="#contacto">
              {s.secondary}
            </a>
          </div>
        </div>
      </div>
      <div class="hm-wrap">
        <div class="hm-perks">
          <h3 class="hm-perks__title">{s.perksTitle}</h3>
          <ul>
            {s.perks.map((k) => (
              <Perk key={k.name} {...k} />
            ))}
          </ul>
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
                <a class="hm-card__link" href="/guide#esencial">
                  {s.explore}
                </a>
              </div>
            </article>
          ))}
        </div>
        <p class="hm-center">
          <a class="hm-btn hm-btn--ghost" href="/guide">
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
  const [entered, setEntered] = useState(false);

  return (
    <div class="hm">
      <Intro onDone={() => setEntered(true)} />
      <Runner entered={entered} />
      <Header plain />
      <main>
        <Hero entered={entered} />
        <Facts />
        <Inn />
        <Sights />
        <Reviews />
        <More />
      </main>
      <Footer />
    </div>
  );
}
