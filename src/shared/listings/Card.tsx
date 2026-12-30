import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import type { Rsvps } from '@/core/listings/types';
import { calm } from '@/shared/anim/fly';
import { route } from './route';
import { creditOf, dayName, howLong, type Item } from './show';
import { GoButton } from './Way';
import './listings.css';

export const Photo = ({ item }: { item: Pick<Item, 'photo' | 'tile' | 'focus'> }) =>
  item.photo ? <img src={item.photo} alt="" loading="lazy" style={{ objectPosition: item.focus }} /> : <img class="ls-tile" src={item.tile} alt="" loading="lazy" />;

/** Rhombuses for what the team recommends. */
export const Stars = ({ n }: { n: number }) =>
  n > 0 ? (
    <span class="ls-stars">
      <span aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          <i key={i} />
        ))}
      </span>
      {T.stars[n]}
    </span>
  ) : null;

/** Says that a place is paid for, ours or made up. */
export const Badge = ({ item }: { item: Item }) => {
  const text = item.sample ? T.sample : item.own ? T.own : item.plan === 'cover' ? T.ad : item.plan === 'featured' ? T.ally : '';
  return text ? <span class={`ls-badge${item.sample ? ' ls-badge--sample' : ''}`}>{text}</span> : null;
};

/** What is on its menu, and what it costs. */
export const Menu = ({ item }: { item: Item }) =>
  item.menu.length ? (
    <dl class="ls-menu" aria-label={T.card.menu}>
      {item.menu.map(([dish, price]) => (
        <div key={dish}>
          <dt>{dish}</dt>
          <dd>{price}</dd>
        </div>
      ))}
    </dl>
  ) : null;

/** Who took the picture (the free ones ask for it), and whether it is of the place itself. */
export const Credit = ({ item }: { item: Item }) => {
  const by = creditOf(item);
  if (!by && !item.reference) return null;
  return (
    <small class="ls-credit">
      {item.reference && `${T.card.reference}. `}
      {by && (
        <a href={`${explore.commons}${by.page}`} target="_blank" rel="noopener">
          {T.card.photo} {by.by}, {by.licence}
        </a>
      )}
    </small>
  );
};

export function Card({ item, onOpen, plain, mine }: { item: Item; onOpen?: () => void; /** All the same size, whatever they pay. */ plain?: boolean; /** Already in the visitor's route. */ mine?: boolean }) {
  const size = plain ? 'free' : item.plan;
  return (
    <article class={`ls-card ls-card--${size}`}>
      <button type="button" class="ls-card__open" onClick={onOpen} disabled={!onOpen}>
        <span class="ls-card__photo">
          <Photo item={item} />
          <Badge item={item} />
        </span>
        <span class="ls-card__words">
          <small>{item.kind}</small>
          <strong>{item.name}</strong>
          <span>{item.short}</span>
          <Stars n={item.stars} />
          {mine && <em>{T.card.mine}</em>}
        </span>
      </button>
    </article>
  );
}

/** A window over the page: it closes with its button, the Escape key or a touch outside. */
export function Sheet({ label, onClose, children, cls = '' }: { label: string; onClose: () => void; children: ComponentChildren; cls?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  // before the effects of what is inside, which may measure itself
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.documentElement.classList.add('ls-still');
    return () => {
      // closed by its own page: it goes away without its close event, and must not count itself
      el.dataset.closing = '';
      if (!document.querySelector('dialog[open]:not([data-closing])')) document.documentElement.classList.remove('ls-still');
    };
  }, []);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** Its button weaves the window shut first; Escape and a touch outside close it at once. */
  const leave = () => {
    if (calm()) return ref.current!.close();
    ref.current!.classList.add('is-leaving');
    timer.current = window.setTimeout(() => ref.current?.close(), 320);
  };
  return (
    <dialog ref={ref} class={`ls-sheet ${cls}`} aria-label={label} onClose={() => {
      ref.current!.dataset.closing = '';
      onClose();
    }} onClick={(e) => e.target === ref.current && ref.current!.close()}>
      <div class="ls-sheet__in">
        <button type="button" class="ls-close" aria-label={T.card.close} onClick={leave}>
          <i />
        </button>
        {children}
      </div>
    </dialog>
  );
}

/** Words that wait in grey and turn white one after another: what to read, and in what order. */
const Lit = ({ text }: { text: string }) => (
  <>
    {text.split(' ').map((word, i) => (
      <span key={i} class="ls-lit" style={{ '--scene-word': i }}>
        {word}{' '}
      </span>
    ))}
  </>
);

/** Lights each `data-lit` block as it comes into view, after the ones before it. */
function useLit() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let free = 0;
    const view = new IntersectionObserver(
      (seen) => {
        for (const e of seen.filter((x) => x.isIntersecting)) {
          const el = e.target as HTMLElement;
          view.unobserve(el);
          const now = performance.now();
          const wait = Math.max(0, free - now);
          el.style.setProperty('--scene-wait', `${wait}ms`);
          el.classList.add('is-lit');
          free = now + wait + el.querySelectorAll('.ls-lit').length * 70;
        }
      },
      { threshold: 0.6 },
    );
    ref.current!.querySelectorAll('[data-lit]').forEach((el) => view.observe(el));
    return () => view.disconnect();
  }, []);
  return ref;
}

/** What one needs to know to go: only what is known about it. */
function Known({ item, today }: { item: Item; today: string }) {
  const c = T.card;
  const f = item.facts;
  const rows = [
    [c.day, item.day && `${dayName(item.day)}${item.day.slice(0, 4) === today.slice(0, 4) ? '' : ` ${item.day.slice(0, 4)}`} \u00b7 ${howLong(item.day, today)}`],
    [c.best, item.moments.map((m) => T.when[m]).join(', ')],
    [c.price, f.price],
    [c.hours, f.hours],
    [c.lasts, f.lasts],
    [c.effort, f.effort],
    [c.address, item.address],
    [c.way, f.way],
    [c.bring, f.bring],
  ].filter(([, v]) => v);
  return (
    <>
      {rows.length > 0 && (
        <dl>
          {rows.map(([k, v]) => (
            <div key={k} class={v!.length > 24 ? 'is-long' : undefined} data-lit>
              <dt>{k}</dt>
              <dd>
                <Lit text={v!} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {f.tip && (
        <p class="ls-tip" data-lit>
          <strong>{c.tip}</strong> <Lit text={f.tip} />
        </p>
      )}
    </>
  );
}

/** "I am going": for what has a date, so that whoever holds it knows how many to expect. */
function Going({ id, rsvps }: { id: string; rsvps: Rsvps }) {
  const [mine, setMine] = useState(() => rsvps.answerOf(id));
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => void rsvps.going(id).then(setCount), [id, mine]);
  const say = (answer: 'yes' | 'no') => {
    const next = mine === answer ? null : answer;
    setFailed(false);
    rsvps.setAnswer(id, next, name.trim()).then(
      () => setMine(next),
      () => setFailed(true),
    );
  };
  const g = T.going;
  return (
    <div class="ls-going">
      <h3>{g.ask}</h3>
      <div role="group" aria-label={g.ask}>
        {(['yes', 'no'] as const).map((a) => (
          <button key={a} type="button" class={mine === a ? 'is-on' : ''} aria-pressed={mine === a} onClick={() => say(a)}>
            {g[a]}
          </button>
        ))}
      </div>
      {!mine && <input type="text" maxLength={40} autocomplete="name" aria-label={g.name} placeholder={g.name} value={name} onInput={(e) => setName(e.currentTarget.value)} />}
      <p role="status">{failed ? g.failed : count > 0 ? g.count(count) : g.first}</p>
    </div>
  );
}

/** Everything about a place, and the ways to get to it. `onGo`: the visitor went on to the business. */
export function Story({ item, today, onGo, onKeep, rsvps }: { item: Item; today: string; onGo: () => void; /** Without it there is no button to keep it. */ onKeep?: () => void; rsvps?: Rsvps }) {
  const c = T.card;
  const inside = item.site.startsWith('/');
  const lit = useLit();
  return (
    // a touch lights everything at once, for who does not want to wait
    <div class="ls-detail" ref={lit} onClick={(e) => e.currentTarget.classList.add('is-all')}>
      <p class="hm-kicker">{item.kind}</p>
      <h2>{item.name}</h2>
      <Stars n={item.stars} />
      <p class="ls-story" data-lit>
        <Lit text={item.story || item.short} />
      </p>
      {item.day && rsvps && <Going key={item.id} id={item.id} rsvps={rsvps} />}
      {item.gallery.length > 0 && (
        <div class="ls-gallery">
          {item.gallery.map((g, i) => (
            <img key={i} src={g} alt="" loading="lazy" />
          ))}
        </div>
      )}
      <Known item={item} today={today} />
      {item.menu.length > 0 && <h3>{c.menu}</h3>}
      <Menu item={item} />
      <div class="hm-actions">
        {item.query && <GoButton place={item} onGo={onGo} />}
        {onKeep && (
          <button type="button" class="hm-btn hm-btn--ghost" onClick={onKeep}>
            {route.value.includes(item.name) ? c.kept : c.keep}
          </button>
        )}
      </div>
      {(item.chat || item.site) && (
        <p class="ls-detail__links">
          {item.chat && (
            <a href={item.chat} target="_blank" rel="noopener" onClick={onGo}>
              {c.chat}
            </a>
          )}
          {item.site && (
            <a href={item.site} {...(inside ? {} : { target: '_blank', rel: 'noopener nofollow' })} onClick={onGo}>
              {c.site}
            </a>
          )}
        </p>
      )}
      {!item.listed && (item.facts.price || item.facts.hours) && <p class="ls-detail__fix">{c.check}</p>}
      <Credit item={item} />
      {item.listed && !item.own && (
        <p class="ls-detail__fix">
          <a href={`/join/${item.id}`}>{c.fix}</a>
        </p>
      )}
    </div>
  );
}

/** The same, in a window with its picture. */
export function Details({ item, onClose, ...rest }: { item: Item; today: string; rsvps: Rsvps; onClose: () => void; onGo: () => void; onKeep: () => void }) {
  return (
    <Sheet label={item.name} onClose={onClose} cls="ls-more">
      <div class="ls-detail__photo">
        <Photo item={item} />
        <Badge item={item} />
      </div>
      <Story item={item} {...rest} />
    </Sheet>
  );
}
