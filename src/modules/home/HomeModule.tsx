import { assets } from '@/config/assets';
import { site as T } from '@/config/strings/site';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Relief } from '@/shared/brand/Relief';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Intro } from './intro/Intro';
import { Reel } from './Reel';
import { Runner } from './Runner';
import { Sleeper } from './Sleeper';
import { useScene } from './useScene';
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
      <button type="button" class={`hm-pocket${up ? ' is-up' : ''}`} aria-pressed={up} onClick={() => setUp(!up)} onBlur={() => setUp(false)}>
        <img src={assets.inn[picture]} alt="" loading="lazy" />
        <span style={{ backgroundImage: `url(${assets.inn.weave})` }}>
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
      <h3 class="hm-wrap hm-pockets__title">{s.perksTitle}</h3>
      <ul class="hm-wrap hm-pockets">
        {s.perks.map((k) => (
          <Perk key={k.name} {...k} />
        ))}
      </ul>
    </section>
  );
}

/** The four doors: the title shows in the middle and goes up, then the cards come one by one. */
function Guide() {
  const s = T.guide;
  const ref = useScene<HTMLElement>();
  return (
    <section class="hm-section--light hm-guide" id="guia" ref={ref}>
      <div class="hm-scene">
        <header class="hm-scene__head" data-head>
          <span class="hm-scene__index" aria-hidden="true">
            {s.index}
          </span>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
        </header>
        <ul class="hm-wrap hm-doors">
          {s.doors.map((d, i) => (
            <li key={d.id} data-card style={{ '--scene-i': i }}>
              <a class={`hm-door hm-door--${d.id}`} href={`/guide/${d.id}`}>
                <span class="hm-door__head">
                  <img class="hm-door__icon" src={assets.doorMarks[d.id]} alt="" loading="lazy" />
                  <strong>{d.name}</strong>
                  <span>{d.text}</span>
                </span>
                <span class="hm-door__view">
                  <img src={assets.doors[d.id]} alt="" loading="lazy" />
                </span>
              </a>
            </li>
          ))}
        </ul>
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

/** How each of the three photos lies when they are a pile: its offset, its tilt and its height in the pile. */
const PILE = [
  { x: -76, y: 12, r: -14, z: 1 },
  { x: 0, y: -14, r: -2, z: 2 },
  { x: 76, y: 8, r: 12, z: 3 },
] as const;

/** Three photos in a pile; touched, they spread out and each one leads to its place. The move is played from where each began (FLIP). */
function Trio() {
  const s = T.more;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const was = useRef<{ x: number; y: number; w: number }[] | null>(null);
  const cards = () => [...(root.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])];

  const toggle = (next: boolean) => {
    was.current = cards().map((c) => {
      const r = c.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: c.offsetWidth };
    });
    setOpen(next);
  };

  useLayoutEffect(() => {
    const from = was.current;
    was.current = null;
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cards().forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const was = from[i];
      if (!was) return;
      const tilt = `${PILE[i]?.r ?? 0}deg`;
      c.animate(
        {
          transform: [`translate(${was.x - (r.left + r.width / 2)}px, ${was.y - (r.top + r.height / 2)}px) scale(${was.w / c.offsetWidth})`, 'none'],
          rotate: open ? [tilt, '0deg'] : ['0deg', tilt],
        },
        { duration: 700, easing: 'cubic-bezier(0.34, 1.35, 0.5, 1)' },
      );
    });
  }, [open]);

  return (
    <div class={`hm-trio${open ? ' is-open' : ''}`} ref={root}>
      <div class="hm-trio__bar">
        {open && (
          <button type="button" class="hm-btn hm-btn--ghost" onClick={() => toggle(false)}>
            {'\u2190'} {s.back}
          </button>
        )}
      </div>
      <div class="hm-trio__stage">
        {s.items.map((c, i) => (
          <div class="hm-trio__item" key={c.name}>
            <a
              data-card
              class="hm-trio__card"
              href={c.href}
              aria-label={open ? c.name : s.open}
              style={{ '--scene-x': PILE[i]?.x, '--scene-y': PILE[i]?.y, '--scene-r': PILE[i]?.r, '--scene-z': PILE[i]?.z }}
              onClick={(e) => {
                if (open) return;
                e.preventDefault();
                toggle(true);
              }}
            >
              <img src={assets.site[c.photo satisfies Photo]} alt="" loading="lazy" draggable={false} />
            </a>
            <div class="hm-trio__info">
              <h3>{c.name}</h3>
              <p>{c.text}</p>
              <a class="hm-btn hm-btn--ghost" href={c.href}>
                {c.link}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Where one box lies, as a move that ends in the other: its centre, and how much bigger it is. */
const lift = (from: DOMRect, to: HTMLElement) => {
  const r = to.getBoundingClientRect();
  return `translate(${from.left + from.width / 2 - (r.left + r.width / 2)}px, ${from.top + from.height / 2 - (r.top + r.height / 2)}px) scale(${from.width / to.offsetWidth})`;
};

/** The things with the mark on them: a strip to slide sideways; the one touched flies to the middle and tells about itself. */
function Merch() {
  const s = T.merch;
  const [at, setAt] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const cells = useRef<(HTMLElement | null)[]>([]);
  const big = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const item = at === null ? undefined : s.items[at];

  useLayoutEffect(() => {
    const from = at === null ? null : cells.current[at];
    const to = big.current;
    if (!from || !to || calm()) return;
    to.animate({ transform: [lift(from.getBoundingClientRect(), to), 'none'] }, { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)' });
  }, [at]);

  const close = () => {
    const from = at === null ? null : cells.current[at];
    const to = big.current;
    if (at === null || leaving) return;
    const done = () => {
      setAt(null);
      setLeaving(false);
    };
    if (!from || !to || calm()) return done();
    setLeaving(true);
    const back = to.animate({ transform: ['none', lift(from.getBoundingClientRect(), to)] }, { duration: 650, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'forwards' });
    back.onfinish = done;
  };

  useEffect(() => {
    if (at === null) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const root = document.documentElement;
    root.style.overflow = 'hidden';
    addEventListener('keydown', key);
    return () => {
      root.style.overflow = '';
      removeEventListener('keydown', key);
    };
  }, [at, leaving]);

  const slide = (way: number) => strip.current?.scrollBy({ left: way * strip.current.clientWidth * 0.7, behavior: calm() ? 'auto' : 'smooth' });

  return (
    <section class="hm-section hm-merch" aria-labelledby="merch-title">
      <div class="hm-wrap hm-merch__head">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title" id="merch-title">
          <Title a={s.title} b={s.accent} />
        </h2>
        <p class="hm-text">{s.text}</p>
      </div>
      <ul class="hm-merch__strip" ref={strip}>
        {s.items.map((m, i) => (
          <li key={m.photo}>
            <button type="button" class="hm-merch__item" ref={(el) => void (cells.current[i] = el)} style={at === i ? { visibility: 'hidden' } : undefined} aria-label={`${m.top} ${m.bottom}`} onClick={() => setAt(i)}>
              <img src={assets.merch[m.photo]} alt="" loading="lazy" draggable={false} />
            </button>
          </li>
        ))}
      </ul>
      <div class="hm-wrap hm-merch__arrows">
        <button type="button" class="hm-btn hm-btn--black" aria-label={s.prev} onClick={() => slide(-1)}>
          {'\u2190'}
        </button>
        <button type="button" class="hm-btn hm-btn--black" aria-label={s.next} onClick={() => slide(1)}>
          {'\u2192'}
        </button>
      </div>
      {item && (
        <div class={`hm-merch__stage${leaving ? ' is-leaving' : ''}`} role="dialog" aria-modal="true" aria-label={`${item.top} ${item.bottom}`} onClick={close}>
          <div class="hm-merch__view">
            <p class="hm-merch__big hm-merch__big--top">{item.top}</p>
            <div class="hm-merch__text hm-merch__text--left">
              <strong>{item.left[0]}</strong>
              <p>{item.left[1]}</p>
            </div>
            <div class="hm-merch__photo" ref={big}>
              <img src={assets.merch[item.photo]} alt={`${item.top} ${item.bottom}`} draggable={false} />
            </div>
            <div class="hm-merch__text hm-merch__text--right">
              <strong>{item.right[0]}</strong>
              <p>{item.right[1]}</p>
            </div>
            <p class="hm-merch__big hm-merch__big--bottom">{item.bottom}</p>
          </div>
          <button type="button" class="hm-btn hm-btn--ghost hm-merch__close" onClick={close}>
            {s.close} {'\u2715'}
          </button>
        </div>
      )}
    </section>
  );
}

function More() {
  const s = T.more;
  return (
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
        <Trio />
      </div>
    </section>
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
        <Guide />
        <Reviews />
        <Merch />
        <More />
      </main>
      <Footer />
    </div>
  );
}
