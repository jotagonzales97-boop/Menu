import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { guide as cfg } from '@/config/guide';
import { guideText as T } from '@/config/strings/guide';
import { parseSaved, remaining, type Card } from '@/core/guide/deck';
import { usePageTitle } from '@/shared/brand/Chrome';

type Mode = 'places' | 'trips';
type Item = Card & { photo: keyof typeof assets.guide; tags: readonly string[] };

const s = T.alma;
const decks: Record<Mode, readonly Item[]> = {
  places: s.places.map((p) => ({ ...p, tags: [] })),
  trips: s.trips,
};
const everything = [...decks.places, ...decks.trips];

const icons = {
  back: 'M15 5l-7 7 7 7',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z',
  about: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  places: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  trips: 'M3 19l6-11 4 7 3-4 5 8z',
  skip: 'M6 6l12 12M18 6L6 18',
  undo: 'M9 8L5 12l4 4M5 12h9a5 5 0 0 1 0 10',
  keep: 'M4 13l5 5L20 7',
} as const;

const Icon = ({ id }: { id: keyof typeof icons }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={icons[id]} />
  </svg>
);

function readSaved(): string[] {
  try {
    return parseSaved(localStorage.getItem(cfg.savedKey));
  } catch {
    return [];
  }
}

function Face({ item }: { item: Item }) {
  return (
    <>
      <img src={assets.guide[item.photo]} alt="" draggable={false} style={{ objectPosition: cfg.focus[item.photo] }} />
      <div class="gd-card__words">
        <span class="gd-card__kind">{item.kind}</span>
        <h2>{item.name}</h2>
        {item.tags.length > 0 && <small>{item.tags.join(' \u00b7 ')}</small>}
        <p>{item.text}</p>
      </div>
    </>
  );
}

function Sheet({ title, close, children }: { title: string; close: () => void; children: preact.ComponentChildren }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [close]);
  return (
    <div class="gd-sheet" role="dialog" aria-modal="true" aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button type="button" class="hm-btn hm-btn--black gd-icon" aria-label={s.close} onClick={close}>
          <Icon id="skip" />
        </button>
      </header>
      {children}
    </div>
  );
}

function About() {
  const a = T.about;
  return (
    <div class="gd-info">
      <img src={assets.guide.about} alt={a.photo} />
      <p class="hm-kicker">{a.kicker}</p>
      <h3>
        {a.title} <em>{a.accent}</em> {a.after}
      </h3>
      {a.text.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <ul class="gd-tags">
        {a.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <dl aria-label={T.numbers.label}>
        {T.numbers.items.map((n) => (
          <div key={n.label}>
            <dt>
              {n.value} {n.unit}
            </dt>
            <dd>{n.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * "El Alma": the places (or the day trips) as a pile of cards. Dragged to the right a card is kept, to the left
 * it is passed; what is kept waits behind the heart and stays on the device.
 */
export function Alma() {
  usePageTitle(T.titles.alma);
  const [mode, setMode] = useState<Mode>('places');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState(readSaved);
  const [seen, setSeen] = useState<readonly string[]>(saved);
  const [steps, setSteps] = useState<readonly { name: string; kept: boolean }[]>([]);
  const [drag, setDrag] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<-1 | 0 | 1>(0);
  const [sheet, setSheet] = useState<'saved' | 'about' | null>(null);
  const from = useRef(0);
  const timer = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(cfg.savedKey, JSON.stringify(saved));
    } catch {
      // private mode: what is kept lasts as long as the page
    }
  }, [saved]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const cards = decks[mode];
  const total = remaining(cards, category, query, []).length;
  const left = remaining(cards, category, query, seen);
  const top = left[0];
  const kept = saved.map((n) => everything.find((c) => c.name === n)).filter((c): c is Item => !!c);

  const decide = (keep: boolean) => {
    if (!top || leaving) return;
    const { name } = top;
    setLeaving(keep ? 1 : -1);
    timer.current = window.setTimeout(() => {
      setSeen((v) => [...v, name]);
      setSteps((v) => [...v, { name, kept: keep }]);
      if (keep) setSaved((v) => [...v.filter((n) => n !== name), name]);
      setLeaving(0);
      setDrag(null);
    }, cfg.swipe.outMs);
  };
  const forget = (name: string) => {
    setSaved((v) => v.filter((n) => n !== name));
    setSeen((v) => v.filter((n) => n !== name));
  };
  const undo = () => {
    const last = steps[steps.length - 1];
    if (!last || leaving) return;
    setSteps((v) => v.slice(0, -1));
    if (last.kept) forget(last.name);
    else setSeen((v) => v.filter((n) => n !== last.name));
  };
  const release = () => {
    if (drag === null) return;
    if (Math.abs(drag) > cfg.swipe.threshold) decide(drag > 0);
    else setDrag(null);
  };
  const change = (next: Mode) => {
    setMode(next);
    setCategory('all');
  };

  const moved = leaving ? `translateX(${leaving * 130}%) rotate(${leaving * 18}deg)` : drag !== null ? `translateX(${drag}px) rotate(${drag * cfg.swipe.tilt}deg)` : undefined;
  const leaning = leaving || (drag !== null && Math.abs(drag) > cfg.swipe.threshold / 2 ? Math.sign(drag) : 0);

  return (
    <div class="hm gd gd-alma" style={{ backgroundImage: `url(${assets.deskTable})` }}>
      <header class="gd-bar">
        <a class="hm-btn hm-btn--black gd-icon" href="/#guia" aria-label={T.back}>
          <Icon id="back" />
        </a>
        <h1>{s.title}</h1>
        <button type="button" class="hm-btn hm-btn--black gd-icon" aria-label={s.about} onClick={() => setSheet('about')}>
          <Icon id="about" />
        </button>
        <button type="button" class="hm-btn hm-btn--black gd-icon gd-icon--saved" aria-label={`${s.saved}: ${kept.length}`} onClick={() => setSheet('saved')}>
          <Icon id="heart" />
          {kept.length > 0 && <b key={kept.length}>{kept.length}</b>}
        </button>
      </header>

      <div class="gd-modes" role="group" aria-label={s.modes}>
        {(['places', 'trips'] as const).map((m) => (
          <button type="button" key={m} class={`hm-btn ${mode === m ? 'hm-btn--brand' : 'hm-btn--black'}`} aria-pressed={mode === m} onClick={() => change(m)}>
            <Icon id={m} />
            {m === 'places' ? s.placesMode : s.tripsMode}
          </button>
        ))}
      </div>

      <input class="gd-search" type="search" value={query} placeholder={s.search} aria-label={s.search} onInput={(e) => setQuery(e.currentTarget.value)} />

      <div class="gd-cats" role="group" aria-label={s.filter}>
        {(mode === 'places' ? s.placeFilters : s.tripFilters).map((f) => (
          <button type="button" key={f.id} class={`hm-btn ${category === f.id ? 'hm-btn--brand' : 'hm-btn--black'}`} aria-pressed={category === f.id} onClick={() => setCategory(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <p class="gd-count" aria-live="polite">
        {top ? `${total - left.length + 1} ${s.of} ${total}` : ''}
      </p>

      <div class="gd-pile">
        {!top && (
          <div class="gd-pile__end">
            <p>{total ? s.done : s.none}</p>
            {total > 0 && (
              <button type="button" class="hm-btn hm-btn--brand" onClick={() => (setSeen(saved), setSteps([]))}>
                {s.again}
              </button>
            )}
          </div>
        )}
        {left
          .slice(0, 3)
          .map((item, i) => (
            <article
              key={item.name}
              class={`gd-card gd-card--${i}${i === 0 && drag !== null && !leaving ? ' is-held' : ''}`}
              style={i === 0 ? { transform: moved } : undefined}
              aria-hidden={i > 0}
              onPointerDown={
                i === 0
                  ? (e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      from.current = e.clientX;
                      setDrag(0);
                    }
                  : undefined
              }
              onPointerMove={i === 0 ? (e) => drag !== null && !leaving && setDrag(e.clientX - from.current) : undefined}
              onPointerUp={i === 0 ? release : undefined}
              onPointerCancel={i === 0 ? () => setDrag(null) : undefined}
            >
              <Face item={item} />
              {i === 0 && leaning !== 0 && <span class={`gd-stamp gd-stamp--${leaning > 0 ? 'keep' : 'skip'}`}>{leaning > 0 ? s.keep : s.skip}</span>}
            </article>
          ))
          .reverse()}
      </div>

      <div class="gd-choices">
        <button type="button" class="hm-btn hm-btn--black gd-choice" aria-label={s.skip} disabled={!top} onClick={() => decide(false)}>
          <Icon id="skip" />
        </button>
        <button type="button" class="hm-btn hm-btn--black gd-choice gd-choice--undo" aria-label={s.undo} disabled={!steps.length} onClick={undo}>
          <Icon id="undo" />
        </button>
        <button type="button" class="hm-btn hm-btn--brand gd-choice" aria-label={s.keep} disabled={!top} onClick={() => decide(true)}>
          <Icon id="keep" />
        </button>
      </div>

      {sheet === 'about' && (
        <Sheet title={s.about} close={() => setSheet(null)}>
          <About />
        </Sheet>
      )}
      {sheet === 'saved' && (
        <Sheet title={s.saved} close={() => setSheet(null)}>
          {!kept.length && <p class="gd-empty">{s.empty}</p>}
          <ul class="gd-saved">
            {kept.map((c) => (
              <li key={c.name}>
                <img src={assets.guide[c.photo]} alt="" />
                <div>
                  <small>{c.kind}</small>
                  <strong>{c.name}</strong>
                  {c.tags.length > 0 && <span>{c.tags.join(' \u00b7 ')}</span>}
                  <p>{c.text}</p>
                  <button type="button" class="hm-btn hm-btn--black" onClick={() => forget(c.name)}>
                    {s.remove}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
