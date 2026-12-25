import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import { exploreText as T } from '@/config/strings/explore';
import type { Category } from '@/core/listings/types';
import { route, toggleStop } from './route';
import { howLong, mapUrl, type DateRow, type Item } from './show';
import './listings.css';

/** The woven creature that stands in for a missing photo. */
const tiles: Record<Category, string> = {
  see: assets.doorMarks.alma,
  eat: assets.doorMarks.cocina,
  do: assets.doorMarks.alma,
  shop: assets.doorMarks.cronicas,
  sleep: assets.doorMarks.cronicas,
  learn: assets.doorMarks.carta,
};

export const Photo = ({ item }: { item: Pick<Item, 'photo' | 'category' | 'focus'> }) =>
  item.photo ? <img src={item.photo} alt="" loading="lazy" style={{ objectPosition: item.focus }} /> : <img class="ls-tile" src={tiles[item.category]} alt="" loading="lazy" />;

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

export function Card({ item, onOpen, plain }: { item: Item; onOpen?: () => void; /** All the same size, whatever they pay. */ plain?: boolean }) {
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
        </span>
      </button>
    </article>
  );
}

/** A window over the page: it closes with its button, the Escape key or a touch outside. */
export function Sheet({ label, onClose, children, cls = '' }: { label: string; onClose: () => void; children: ComponentChildren; cls?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.documentElement.classList.add('ls-still');
    return () => document.documentElement.classList.remove('ls-still');
  }, []);
  return (
    <dialog ref={ref} class={`ls-sheet ${cls}`} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current!.close()}>
      <div class="ls-sheet__in">
        <button type="button" class="ls-close" aria-label={T.card.close} onClick={() => ref.current!.close()}>
          <i />
        </button>
        {children}
      </div>
    </dialog>
  );
}

/** Everything about a place, and the ways to get to it. `onGo`: the visitor went on to the business. */
export function Details({ item, today, onClose, onGo }: { item: Item; today: string; onClose: () => void; onGo: () => void }) {
  const c = T.card;
  const kept = route.value.includes(item.name);
  const inside = item.site.startsWith('/');
  const facts = [
    [c.day, item.day && `${date(item.day)} · ${howLong(item.day, today)}`],
    [c.hours, item.hours],
    [c.address, item.address],
  ].filter(([, v]) => v);
  return (
    <Sheet label={item.name} onClose={onClose}>
      <div class="ls-detail__photo">
        <Photo item={item} />
        <Badge item={item} />
      </div>
      <div class="ls-detail">
        <p class="hm-kicker">{item.kind}</p>
        <h2>{item.name}</h2>
        <Stars n={item.stars} />
        <p>{item.story || item.short}</p>
        {facts.length > 0 && (
          <dl>
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div class="hm-actions">
          {item.query && (
            <a class="hm-btn hm-btn--brand" href={mapUrl(item.query)} target="_blank" rel="noopener" onClick={onGo}>
              {c.map}
            </a>
          )}
          <button type="button" class="hm-btn hm-btn--ghost" aria-pressed={kept} onClick={() => toggleStop(item.name)}>
            {kept ? c.kept : c.keep}
          </button>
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
        {item.listed && !item.own && (
          <p class="ls-detail__fix">
            <a href={`/join/${item.id}`}>{c.fix}</a>
          </p>
        )}
      </div>
    </Sheet>
  );
}

const date = (day: string): string => `${Number(day.slice(8))} ${T.agenda.months[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;

/** The dates ahead, each with its day in big figures. */
export function Dates({ rows, today, onOpen }: { rows: readonly DateRow[]; today: string; onOpen: (item: Item) => void }) {
  return (
    <ol class="ls-dates">
      {rows.map((r) => (
        <li key={r.id}>
          <span class="ls-dates__day" aria-hidden="true">
            <b>{Number(r.day.slice(8))}</b>
            {T.agenda.months[Number(r.day.slice(5, 7)) - 1]}
          </span>
          <div>
            <small>
              <time dateTime={r.day}>{howLong(r.day, today)}</time>
            </small>
            {r.item ? (
              <button type="button" onClick={() => onOpen(r.item!)}>
                {r.name}
              </button>
            ) : (
              <strong>{r.name}</strong>
            )}
            <p>{r.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
