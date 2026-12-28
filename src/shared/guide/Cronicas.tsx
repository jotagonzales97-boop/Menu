import type { ComponentChildren, VNode } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import { assets } from '@/config/assets';
import { chronicles, type Chronicle, type Part } from '@/config/strings/chronicles';
import { guideText as T } from '@/config/strings/guide';
import { usePageTitle } from '@/shared/brand/Chrome';
import './guide.css';

const photos: Record<string, string> = { ...assets.guide, ...assets.food };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One leaf. The engine rewrites the style of the outer box, so everything drawn lives in the inner one. */
const Leaf = ({ kind, art, children }: { kind: 'cover' | 'sheet'; art?: string; children?: ComponentChildren }) => (
  <div class={`gd-page gd-page--${kind}${art ? ' gd-page--art' : ''}`} data-density={kind === 'cover' ? 'hard' : 'soft'}>
    <div class="gd-page__in" style={kind === 'cover' && !art ? undefined : { backgroundImage: `url(${art ?? assets.notebookPage})` }}>
      {children}
    </div>
  </div>
);

/** One line of an index: its number, what it is, and where it leads. */
const Row = ({ n, kind, name, photo, go }: { n: number; kind?: string; name: string; photo?: string; go: () => void }) => (
  <li>
    <button type="button" class="gd-row" onClick={go}>
      <b>{String(n).padStart(2, '0')}</b>
      {photo && <img src={photo} alt="" />}
      <span>
        {kind && <small>{kind}</small>}
        <strong>{name}</strong>
      </span>
      <i>{'\u2192'}</i>
    </button>
  </li>
);

/** The cover and the index. */
function shelf(open: (id: string) => void): VNode[] {
  const s = T.blog;
  return [
    <Leaf key="cover" kind="cover" art={assets.notebookCover}>
      <h1 class="gd-sr">{`${s.title} ${s.accent}`}</h1>
    </Leaf>,
    <Leaf key="index" kind="sheet">
      <h2>{T.book.index}</h2>
      <ul class="gd-rows">
        {chronicles.map((c, i) => (
          <Row key={c.id} n={i + 1} kind={c.kind} name={c.name} photo={photos[c.photo]} go={() => open(c.id)} />
        ))}
      </ul>
    </Leaf>,
  ];
}

/** Where a chronicle's buttons lead: to a leaf of the same notebook, or back to the shelf. */
interface Ways {
  jump: (page: number) => void;
  shelf: () => void;
}

/** The leaf where each part's index lives; the parts follow it. */
const INDEX = 2;

/** One part of a chronicle: all of it on one leaf (the text scrolls when it is long), then the way back to the index. */
function PartLeaf({ part, n, last, ways }: { part: Part; n: number; last: boolean; ways: Ways }) {
  const photo = part.photo ? photos[part.photo] : '';
  return (
    <>
      <p class="gd-page__kicker">
        <b>{String(n).padStart(2, '0')}</b> {part.kicker}
      </p>
      <h2>
        {part.title[0]} <em>{part.title[1]}</em>
      </h2>
      {photo && <img class="gd-page__photo gd-page__photo--banner" src={photo} alt="" />}
      <div class="gd-page__text">
        {part.text.map((t) => (
          <p key={t}>{t}</p>
        ))}
        {part.tip && (
          <div class="gd-page__tip">
            <strong>{part.tip[0]}</strong>
            <p>{part.tip[1]}</p>
          </div>
        )}
      </div>
      <button type="button" class="hm-btn hm-btn--black gd-page__more" onClick={last ? ways.shelf : () => ways.jump(INDEX)}>
        {last ? T.book.other : T.book.back}
      </button>
    </>
  );
}

/** The leaves of one chronicle: its opening, the facts, an index of its parts, the parts, and the invitation. */
function story(c: Chronicle, ways: Ways): VNode[] {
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
    <Leaf key="parts" kind="sheet">
      <h2>{c.name}</h2>
      <ul class="gd-rows gd-rows--parts">
        {c.parts.map((part, i) => (
          <Row key={part.kicker} n={i + 1} name={`${part.title[0]} ${part.title[1]}`} go={() => ways.jump(INDEX + 1 + i)} />
        ))}
      </ul>
      <button type="button" class="hm-btn hm-btn--black gd-page__more" onClick={ways.shelf}>
        {T.book.all}
      </button>
    </Leaf>,
    ...c.parts.map((part, i) => (
      <Leaf key={part.kicker} kind="sheet">
        <PartLeaf part={part} n={i + 1} last={i === c.parts.length - 1} ways={ways} />
      </Leaf>
    )),
    <Leaf key="end" kind="cover">
      <h2>{T.food.invite.title}</h2>
      <p>{T.food.invite.text}</p>
      <a class="hm-btn hm-btn--cafe" href="/menu">
        {T.food.invite.button}
      </a>
      <button type="button" class="hm-btn hm-btn--black" onClick={ways.shelf}>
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
      mine = new PageFlip(el, { width: 360, height: 600, size: 'stretch', minWidth: 240, maxWidth: 640, minHeight: 400, maxHeight: 1067, startPage: start, showCover: true, usePortrait: true, maxShadowOpacity: 0.6, flippingTime: 800, mobileScrollSupport: true });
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

/** Where the reader stopped, so leaving and coming back lands on the same leaf. */
const memory: { id: string | null; page: number } = { id: null, page: 0 };

/** The chronicles: a cover and an index, and behind each line of it a notebook of its own. */
export function Cronicas({ onExit }: { /** Inside the app: closes the window. */ onExit?: () => void }) {
  usePageTitle(T.titles.cronicas);
  const engine = useRef<PageFlip | null>(null);
  const [open, setOpen] = useState(memory.id);
  const [at, setAt] = useState(memory.page);
  /** Where the notebook opens. */
  const [start, setStart] = useState(memory.page);
  const chosen = chronicles.find((c) => c.id === open);
  const total = chosen ? chosen.parts.length + 4 : 2;

  const rest = (page: number) => {
    memory.page = page;
    setAt(page);
  };
  const show = (id: string | null, page: number) => {
    memory.id = id;
    setOpen(id);
    setStart(page);
    rest(page);
  };
  const jump = (page: number) => {
    const b = engine.current;
    if (!b) return;
    if (still()) {
      b.turnToPage(page);
      rest(page);
    } else b.flip(page);
  };
  const ways: Ways = { jump, shelf: () => show(null, 1) };
  const here = () => engine.current?.getCurrentPageIndex() ?? at;

  return (
    <div class="hm gd gd-notes" style={{ backgroundImage: `url(${assets.deskTable})` }}>
      <header class="gd-notes__top">
        {onExit ? (
          <button type="button" class="hm-btn hm-btn--black" onClick={onExit}>
            {T.food.exit}
          </button>
        ) : (
          <a class="hm-btn hm-btn--black" href="/#ahora">
            {T.food.exit}
          </a>
        )}
        <p>
          <strong>{chosen ? chosen.kind : T.blog.kicker}</strong>
          <small>{`${at + 1} / ${total}`}</small>
        </p>
      </header>
      <div class="gd-book" aria-label={T.book.label}>
        {chosen ? <Book key={chosen.id} leaves={() => story(chosen, ways)} start={start} engine={engine} onTurn={rest} /> : <Book key="shelf" leaves={() => shelf((id) => show(id, 0))} start={start} engine={engine} onTurn={rest} />}
      </div>
      <div class="gd-notes__thread" aria-hidden="true">
        <i style={{ transform: `scaleX(${(at + 1) / total})` }} />
      </div>
      <div class="gd-notes__turn">
        <button type="button" class="hm-btn hm-btn--black" aria-label={T.book.prev} disabled={at === 0 && !chosen} onClick={() => (at === 0 ? show(null, 1) : jump(here() - 1))}>
          {'\u2190'}
        </button>
        <button type="button" class="hm-btn hm-btn--black" disabled={chosen ? at === INDEX : at === 1} onClick={() => jump(chosen ? INDEX : 1)}>
          {T.book.index}
        </button>
        <button type="button" class="hm-btn hm-btn--black" aria-label={T.book.next} disabled={at >= total - 1} onClick={() => jump(here() + 1)}>
          {'\u2192'}
        </button>
      </div>
    </div>
  );
}
