import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Title, usePageTitle } from '@/shared/brand/Chrome';

/** Page 0 is the cover, 1 the index, 2 the opening of the chronicle. */
const INDEX = 1;
const STORY = 2;
const PAGES = STORY + 1 + T.story.stops.length + 1;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One leaf. The engine rewrites the style of the outer box, so everything drawn lives in the inner one. */
const Leaf = ({ kind, children }: { kind: 'cover' | 'sheet' | 'stop'; children: ComponentChildren }) => (
  <div class={`gd-page gd-page--${kind}`} data-density={kind === 'cover' ? 'hard' : 'soft'}>
    <div class="gd-page__in" style={kind === 'cover' ? undefined : { backgroundImage: `url(${assets.menuSheet})` }}>
      {children}
    </div>
  </div>
);

function leaves(turnTo: (page: number) => void) {
  const s = T.blog;
  const [story, ...others] = s.posts;
  return [
    <Leaf key="cover" kind="cover">
      <p class="hm-kicker">{s.kicker}</p>
      <h1>
        <Title a={s.title} b={s.accent} />
      </h1>
      <img src={assets.doors.cronicas} alt="" />
      <p>{T.book.open}</p>
    </Leaf>,
    <Leaf key="index" kind="sheet">
      <h2>{T.book.index}</h2>
      <ul class="gd-chapters">
        <li>
          <button type="button" class="gd-chapter" onClick={() => turnTo(STORY)}>
            <img src={assets.guide[story.photo]} alt="" />
            <span>
              <strong>{story.name}</strong>
              <small>{T.book.read}</small>
            </span>
          </button>
        </li>
        {[...others, s.featured].map((p) => {
          const href = 'href' in p ? p.href : '';
          const inside = (
            <>
              <img src={assets.guide[p.photo]} alt="" />
              <span>
                <strong>{p.name}</strong>
                <small>{href ? T.book.read : s.soon}</small>
              </span>
            </>
          );
          return (
            <li key={p.name}>
              {href ? (
                <a class="gd-chapter" href={href}>
                  {inside}
                </a>
              ) : (
                <div class="gd-chapter">{inside}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Leaf>,
    <Leaf key="story" kind="sheet">
      <p class="hm-kicker">{story.kind}</p>
      <h2>{story.name}</h2>
      <img class="gd-page__photo" src={assets.guide[story.photo]} alt="" />
      <p>{T.story.intro}</p>
    </Leaf>,
    ...T.story.stops.map((stop) => (
      <Leaf key={stop.year} kind="stop">
        <p class="gd-page__year">{stop.year}</p>
        <h2>{stop.name}</h2>
        <img class="gd-page__photo" src={assets.guide[stop.photo]} alt="" />
        <p>{stop.text}</p>
      </Leaf>
    )),
    <Leaf key="end" kind="cover">
      <h2>{T.food.invite.title}</h2>
      <p>{T.food.invite.text}</p>
      <a class="hm-btn hm-btn--cafe" href="/menu">
        {T.food.invite.button}
      </a>
    </Leaf>,
  ];
}

/** The chronicles: a notebook that fills the screen, its leaves turned by a tap, a drag or the arrows. */
export function Cronicas() {
  usePageTitle(T.titles.cronicas);
  const block = useRef<HTMLDivElement>(null);
  const book = useRef<PageFlip | null>(null);
  const [at, setAt] = useState(0);

  const turnTo = (page: number) => (still() ? (book.current?.turnToPage(page), setAt(page)) : book.current?.flip(page));
  const step = (by: 1 | -1) => {
    const b = book.current;
    if (!b) return;
    if (still()) turnTo(Math.min(PAGES - 1, Math.max(0, at + by)));
    else if (by > 0) b.flipNext();
    else b.flipPrev();
  };

  useEffect(() => {
    let gone = false;
    void import('page-flip/dist/js/page-flip.module.js').then(({ PageFlip }) => {
      const el = block.current;
      if (gone || !el) return;
      const b = new PageFlip(el, { width: 360, height: 600, size: 'stretch', minWidth: 240, maxWidth: 460, minHeight: 400, maxHeight: 767, showCover: true, usePortrait: true, maxShadowOpacity: 0.5, flippingTime: 800, mobileScrollSupport: false });
      b.loadFromHTML(el.querySelectorAll<HTMLElement>('.gd-page'));
      b.on('flip', (e) => setAt(e.data));
      book.current = b;
    });
    return () => {
      gone = true;
      const b = book.current;
      if (!b) return;
      // the engine never stops its frame loop: leave it nothing to draw
      b.getRender().render = () => undefined;
      b.destroy();
      book.current = null;
    };
  }, []);

  // built once: the engine moves these nodes, so they must not be drawn again
  const pages = useMemo(
    () => (
      <div class="gd-book__block" ref={block}>
        {leaves((page) => (still() ? (book.current?.turnToPage(page), setAt(page)) : book.current?.flip(page)))}
      </div>
    ),
    [],
  );

  return (
    <main class="hm gd gd-notes">
      <a class="hm-btn hm-btn--black gd-notes__out" href="/#guia">
        {T.food.exit}
      </a>
      <div class="gd-book" aria-label={T.book.label}>
        {pages}
      </div>
      <div class="gd-notes__thread" aria-hidden="true">
        <i style={{ transform: `scaleX(${at / (PAGES - 1)})` }} />
      </div>
      <div class="gd-notes__turn">
        <button type="button" class="hm-btn hm-btn--black" aria-label={T.book.prev} disabled={at === 0} onClick={() => step(-1)}>
          {'\u2190'}
        </button>
        <button type="button" class="hm-btn hm-btn--black" disabled={at === INDEX} onClick={() => turnTo(INDEX)}>
          {T.book.index}
        </button>
        <button type="button" class="hm-btn hm-btn--black" aria-label={T.book.next} disabled={at >= PAGES - 1} onClick={() => step(1)}>
          {'\u2192'}
        </button>
      </div>
    </main>
  );
}
