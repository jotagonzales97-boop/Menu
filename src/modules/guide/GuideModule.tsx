import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Relief } from '@/shared/brand/Relief';
import { useState } from 'preact/hooks';
import { Row } from './Row';
import './guide.css';

type Photo = keyof typeof assets.guide;
const photo = (key: Photo) => assets.guide[key];

function Hero() {
  const s = T.hero;
  return (
    <section class="gd-hero">
      <img src={photo('welcome')} alt={s.photo} />
      <div class="hm-wrap">
        <p class="hm-kicker">{s.kicker}</p>
        <h1>
          {s.title}
          <em>{s.accent}</em>
        </h1>
        <p class="gd-hero__lead">{s.lead}</p>
        <div class="hm-actions">
          <a class="hm-btn hm-btn--brand" href="#capitulos">
            {s.primary}
          </a>
          <a class="hm-btn hm-btn--ghost" href="/lodging">
            {s.secondary}
          </a>
        </div>
      </div>
    </section>
  );
}

function Letter() {
  const s = T.letter;
  return (
    <section class="hm-section gd-letter">
      <div class="hm-wrap">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title">{s.title}</h2>
        <p class="gd-letter__text">{s.text}</p>
        <p class="gd-letter__sign">
          <strong>{s.sign}</strong>
          <small>{s.note}</small>
        </p>
      </div>
    </section>
  );
}

function Chapters() {
  const s = T.chapters;
  return (
    <section class="hm-section hm-section--light" id="capitulos">
      <div class="hm-wrap">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title">
          <Title a={s.title} b={s.accent} />
        </h2>
        <div class="gd-chapters">
          {s.items.map((c) => (
            <a class="gd-shot" key={c.name} href={c.href}>
              <img src={photo(c.photo)} alt="" loading="lazy" />
              <span class="gd-shot__words">
                <strong>{c.name}</strong>
                <span>{c.text}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function About() {
  const s = T.about;
  return (
    <section class="hm-section hm-section--dark" id="sobre">
      <div class="hm-wrap gd-about">
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} /> {s.after}
          </h2>
          {s.text.map((p) => (
            <p class="hm-text" key={p}>
              {p}
            </p>
          ))}
          <ul class="gd-tags">
            {s.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <figure class="gd-about__photo">
          <img src={photo('towers')} alt={s.photo} loading="lazy" />
          <figcaption>
            <small>{s.badge.kicker}</small>
            {s.badge.text}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function Numbers() {
  const s = T.numbers;
  return (
    <section class="gd-numbers" aria-label={s.label}>
      <dl class="hm-wrap gd-numbers__city">
        {s.items.map((n) => (
          <div key={n.label}>
            <dt>
              <span class="hm-sr">
                {n.value} {n.unit}
              </span>
              <Relief text={`${n.value}${n.unit}`} cls="hm-relief" />
            </dt>
            <dd>{n.label}</dd>
          </div>
        ))}
      </dl>
      <p class="hm-wrap gd-numbers__house">{s.house}</p>
      <dl class="hm-wrap gd-numbers__ours">
        {s.ours.map((n) => (
          <div key={n.label}>
            <dt>{n.value}</dt>
            {n.stars && (
              <dd class="gd-numbers__stars" aria-hidden="true">
                {n.stars}
              </dd>
            )}
            <dd>{n.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Essential() {
  const s = T.essential;
  const [filter, setFilter] = useState<string>('all');
  const shown = s.items.filter((p) => filter === 'all' || (p.in as readonly string[]).includes(filter));
  return (
    <section class="hm-section hm-section--dark" id="esencial">
      <header class="hm-wrap gd-head">
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
        </div>
        <p class="hm-text">{s.text}</p>
      </header>
      <div class="hm-wrap hm-actions gd-filters" role="group" aria-label={s.filter}>
        {s.filters.map((f) => (
          <button type="button" key={f.id} class={`hm-btn ${filter === f.id ? 'hm-btn--brand' : 'hm-btn--black'}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <Row previous={s.previous} next={s.next}>
        {shown.map((p) => (
          <article class="gd-shot gd-shot--tall" key={p.name}>
            <img src={photo(p.photo)} alt={p.name} loading="lazy" />
            <span class="gd-pill">{p.kind}</span>
            <div class="gd-shot__words">
              <h3>{p.name}</h3>
              <p>{p.text}</p>
            </div>
          </article>
        ))}
      </Row>
    </section>
  );
}

function Trips() {
  const s = T.trips;
  return (
    <section class="hm-section hm-section--light" id="viajes">
      <header class="hm-wrap gd-head">
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
        </div>
      </header>
      <Row previous={s.previous} next={s.next}>
        {s.items.map((p) => (
          <article class="gd-trip" key={p.name}>
            <div class="gd-trip__photo">
              <img src={photo(p.photo)} alt={p.name} loading="lazy" />
              <span>
                {p.tags.map((t) => (
                  <span class="gd-pill" key={t}>
                    {t}
                  </span>
                ))}
              </span>
            </div>
            <div class="gd-trip__body">
              <small>{p.kind}</small>
              <h3>{p.name}</h3>
              <p>{p.text}</p>
              <a class="hm-btn hm-btn--black" href="#contacto">
                {s.ask}
              </a>
            </div>
          </article>
        ))}
      </Row>
    </section>
  );
}

function Food() {
  const s = T.food;
  return (
    <section class="hm-section hm-section--dark" id="comer">
      <header class="hm-wrap gd-head">
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title hm-title--stack">
            <Title a={s.title} b={s.accent} />
          </h2>
        </div>
        <p class="hm-text">{s.text}</p>
      </header>
      <div class="hm-wrap gd-food">
        <figure class="gd-food__cafe">
          <img src={photo('window')} alt={s.photo} loading="lazy" />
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
  );
}

function Blog() {
  const s = T.blog;
  const f = s.featured;
  return (
    <section class="hm-section hm-section--light" id="blog">
      <header class="hm-wrap gd-head">
        <div>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title hm-title--stack">
            <Title a={s.title} b={s.accent} />
          </h2>
        </div>
        <p class="hm-text">{s.text}</p>
      </header>
      <div class="hm-wrap gd-blog">
        <article class="gd-blog__main">
          <img src={photo(f.photo)} alt="" loading="lazy" />
          <small>{f.kind}</small>
          <h3>{f.name}</h3>
          <p>{f.text}</p>
        </article>
        <div>
          {s.posts.map((p) => (
            <article class="gd-post" key={p.name}>
              <img src={photo(p.photo)} alt="" loading="lazy" />
              <div>
                <small>{p.kind}</small>
                <h3>{p.name}</h3>
                <p>{p.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Visit() {
  const s = T.visit;
  const half = (p: typeof s.inn | typeof s.cafe, href: string, cls: string) => (
    <article class="gd-place">
      <p class="hm-kicker">{p.kicker}</p>
      <h3>{p.name}</h3>
      <p>{p.text}</p>
      <small>{p.price}</small>
      <a class={`hm-btn ${cls}`} href={href}>
        {p.link}
      </a>
    </article>
  );
  return (
    <section class="hm-section hm-section--dark gd-visit">
      <header class="hm-wrap hm-center">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title">{s.title}</h2>
        <p class="hm-text">{s.text}</p>
      </header>
      <div class="gd-school">
        <img src={photo('school')} alt={s.school.photo} loading="lazy" />
        <div class="hm-wrap">
          <p class="hm-kicker">{s.school.kicker}</p>
          <h3>{s.school.name}</h3>
          <p>{s.school.text}</p>
          <small>{s.school.price}</small>
          <a class="hm-btn hm-btn--brand" href="#contacto">
            {s.school.link}
          </a>
        </div>
      </div>
      <div class="hm-wrap gd-places">
        {half(s.inn, '/lodging', 'hm-btn--ghost')}
        {half(s.cafe, '/menu', 'hm-btn--brand')}
      </div>
    </section>
  );
}

/** The city guide: the current site's guide page rebuilt with the brand's type, colours and buttons. */
export function GuideModule() {
  usePageTitle(T.title);
  return (
    <div class="hm gd">
      <Header current="/guide" />
      <main>
        <Hero />
        <Letter />
        <Chapters />
        <About />
        <Numbers />
        <Essential />
        <Trips />
        <Food />
        <Blog />
        <Visit />
      </main>
      <Footer />
    </div>
  );
}
