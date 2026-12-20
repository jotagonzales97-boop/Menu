import type { ComponentChildren, VNode } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import { assets } from '@/config/assets';
import { chronicles, type Chronicle, type Part } from '@/config/strings/chronicles';
import { guideText as T } from '@/config/strings/guide';
import { pieces } from '@/core/guide/pieces';
import { Title, usePageTitle } from '@/shared/brand/Chrome';

/** Letters a bite of writing may have: with a photo above it, and alone on the leaf. */
const WITH_PHOTO = 170;
const ALONE = 300;

const photos: Record<string, string> = { ...assets.guide, ...assets.food };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One leaf. The engine rewrites the style of the outer box, so everything drawn lives in the inner one. */
const Leaf = ({ kind, children }: { kind: 'cover' | 'sheet'; children: ComponentChildren }) => (
  <div class={`gd-page gd-page--${kind}`} data-density={kind === 'cover' ? 'hard' : 'soft'}>
    <div class="gd-page__in" style={kind === 'cover' ? undefined : { backgroundImage: `url(${assets.notebookPage})` }}>
      {children}
    </div>
  </div>
);

/** A part of a chronicle, told one bite at a time; its boxed note comes last. */
function Bites({ part, n }: { part: Part; n: number }) {
  const photo = part.photo ? photos[part.photo] : '';
  const bites = useMemo(() => pieces(part.text, photo ? WITH_PHOTO : ALONE, ALONE), [part, photo]);
  const total = bites.length + (part.tip ? 1 : 0);
  const [at, setAt] = useState(0);
  const tip = at === bites.length ? part.tip : undefined;
  return (
    <>
      <p class="gd-page__kicker">
        <b>{String(n).padStart(2, '0')}</b> {part.kicker}
      </p>
      <h2>
        {part.title[0]} <em>{part.title[1]}</em>
      </h2>
      {at === 0 && photo && <img class="gd-page__photo" src={photo} alt="" />}
      <div class={`gd-page__bite${tip ? ' gd-page__bite--tip' : ''}`} key={at}>
        {tip && <strong>{tip[0]}</strong>}
        <p>{tip ? tip[1] : bites[at]}</p>
      </div>
      {total > 1 && (
        <>
          <span class="gd-page__dots" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} class={i === at ? 'is-on' : ''} />
            ))}
          </span>
          <button type="button" class="hm-btn hm-btn--black gd-page__more" onClick={() => setAt((at + 1) % total)}>
            {at + 1 === total ? T.book.again : T.book.more}
          </button>
        </>
      )}
    </>
  );
}

/** The cover and the index. */
function shelf(open: (id: string) => void): VNode[] {
  const s = T.blog;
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
        {chronicles.map((c) => (
          <li key={c.id}>
            <button type="button" class="gd-chapter" onClick={() => open(c.id)}>
              <img src={photos[c.photo]} alt="" />
              <span>
                <small>{c.kind}</small>
                <strong>{c.name}</strong>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Leaf>,
  ];
}

/** The leaves of one chronicle. */
function story(c: Chronicle, back: () => void): VNode[] {
  return [
    <Leaf key="open" kind="sheet">
      <p class="gd-page__kicker">{c.kind}</p>
      <h2>{c.name}</h2>
      <img class="gd-page__photo" src={photos[c.photo]} alt="" />
      <p>{c.lead}</p>
    </Leaf>,
    <Leaf key="facts" kind="sheet">
      <h2>{T.book.glance}</h2>
      <dl class="gd-facts">
        {c.facts.map(([label, value, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </Leaf>,
    ...c.parts.map((part, i) => (
      <Leaf key={part.kicker} kind="sheet">
        <Bites part={part} n={i + 1} />
      </Leaf>
    )),
    <Leaf key="end" kind="cover">
      <h2>{T.food.invite.title}</h2>
      <p>{T.food.invite.text}</p>
      <a class="hm-btn hm-btn--cafe" href="/menu">
        {T.food.invite.button}
      </a>
      <button type="button" class="hm-btn hm-btn--black" onClick={back}>
        {T.book.other}
      </button>
    </Leaf>,
  ];
}

/** The notebook itself: the engine takes the leaves as they are drawn once, so a new set is a new Book (key). */
function Book({ leaves, start, engine, onTurn }: { leaves: () => VNode[]; start: number; engine: { current: PageFlip | null }; onTurn: (page: number) => void }) {
  const block = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let gone = false;
    let mine: PageFlip | null = null;
    void import('page-flip/dist/js/page-flip.module.js').then(({ PageFlip }) => {
      const el = block.current;
      if (gone || !el) return;
      mine = new PageFlip(el, { width: 360, height: 600, size: 'stretch', minWidth: 240, maxWidth: 440, minHeight: 400, maxHeight: 734, startPage: start, showCover: true, usePortrait: true, maxShadowOpacity: 0.6, flippingTime: 800, mobileScrollSupport: false });
      mine.loadFromHTML(el.querySelectorAll<HTMLElement>('.gd-page'));
      mine.on('flip', (e) => onTurn(e.data));
      engine.current = mine;
    });
    return () => {
      gone = true;
      if (!mine) return;
      // the engine never stops its frame loop: leave it nothing to draw
      mine.getRender().render = () => undefined;
      mine.destroy();
      engine.current = null;
    };
  }, []);

  // built once: the engine moves these nodes, so they must not be drawn again
  return useMemo(
    () => (
      <div class="gd-book__block" ref={block}>
        {leaves()}
      </div>
    ),
    [],
  );
}

/** The chronicles: a cover and an index, and behind each line of it a notebook of its own. */
export function Cronicas() {
  usePageTitle(T.titles.cronicas);
  const engine = useRef<PageFlip | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  /** Where the shelf opens: its cover on arriving, its index on coming back. */
  const [start, setStart] = useState(0);
  const chosen = chronicles.find((c) => c.id === open);
  const total = chosen ? chosen.parts.length + 3 : 2;

  const show = (id: string | null, page: number) => {
    setOpen(id);
    setStart(page);
    setAt(page);
  };
  const turnTo = (page: number) => {
    const b = engine.current;
    if (!b) return;
    if (still()) {
      b.turnToPage(page);
      setAt(page);
    } else if (page === at + 1) b.flipNext();
    else if (page === at - 1) b.flipPrev();
    else b.flip(page);
  };

  return (
    <main class="hm gd gd-notes">
      <div class="gd-notes__band" style={{ backgroundImage: `url(${assets.notebookPage})` }} aria-hidden="true" />
      <header class="gd-notes__top">
        <a class="hm-btn hm-btn--black" href="/#guia">
          {T.food.exit}
        </a>
        <p>
          <strong>{chosen ? chosen.kind : T.blog.kicker}</strong>
          <small>{`${at + 1} / ${total}`}</small>
        </p>
      </header>
      <div class="gd-book" aria-label={T.book.label}>
        {chosen ? <Book key={chosen.id} leaves={() => story(chosen, () => show(null, 1))} start={0} engine={engine} onTurn={setAt} /> : <Book key="shelf" leaves={() => shelf((id) => show(id, 0))} start={start} engine={engine} onTurn={setAt} />}
      </div>
      <div class="gd-notes__thread" aria-hidden="true">
        <i style={{ transform: `scaleX(${(at + 1) / total})` }} />
      </div>
      <div class="gd-notes__turn">
        <button type="button" class="hm-btn hm-btn--black" aria-label={T.book.prev} disabled={at === 0 && !chosen} onClick={() => (at === 0 ? show(null, 1) : turnTo(at - 1))}>
          {'\u2190'}
        </button>
        <button type="button" class="hm-btn hm-btn--black" disabled={!chosen && at === 1} onClick={() => (chosen ? show(null, 1) : turnTo(1))}>
          {T.book.index}
        </button>
        <button type="button" class="hm-btn hm-btn--black" aria-label={T.book.next} disabled={at >= total - 1} onClick={() => turnTo(at + 1)}>
          {'\u2192'}
        </button>
      </div>
    </main>
  );
}
