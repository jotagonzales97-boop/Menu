import type { ComponentChildren, TargetedPointerEvent } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { explore, type MomentId } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { cssValue } from '@/shared/anim/zoom';
import { Badge, Stars } from '@/shared/listings/Card';
import { dayName, howLong, type Item } from '@/shared/listings/show';
import { Icon } from './Icon';

type Side = -1 | 1;

const cfg = explore.swipe;
/** Where a card ends when it leaves: past the edge of any screen, turned the way it was thrown. */
const out = (side: Side): string => `translate(calc(${side * 50}vw + ${side * 70}%), 6%) rotate(${side * 20}deg)`;
const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The first card teaches how it is done, once a visit, until somebody touches one. */
let taught = false;

/** What is on a card: enough to say yes or no at a glance. */
function Face({ item, today, moment, first }: { item: Item; today: string; moment?: MomentId; first: boolean }) {
  const c = T.card;
  const chips = [item.day && howLong(item.day, today), moment && item.moments.includes(moment) && c.now, item.trip && !item.day && c.trip, item.facts.price, item.facts.lasts].filter(Boolean).slice(0, 3);
  return (
    <>
      {item.tall ? <img src={item.tall} alt="" decoding="async" fetchpriority={first ? 'high' : 'low'} draggable={false} style={{ objectPosition: item.focus }} /> : <img class="ex-card__tile" src={item.tile} alt="" draggable={false} />}
      {item.day && (
        <span class="ex-card__day" aria-hidden="true">
          <b>{dayName(item.day).split(' ')[0]}</b>
          {dayName(item.day).split(' ')[1]}
        </span>
      )}
      <Badge item={item} />
      <div class="ex-card__words">
        <span class="ex-card__kind">{item.kind}</span>
        <h2>{item.name}</h2>
        <Stars n={item.stars} />
        <p>{item.short}</p>
        {chips.length > 0 && (
          <ul>
            {chips.map((t) => (
              <li key={t as string}>{t}</li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

interface Props {
  items: Item[];
  today: string;
  moment?: MomentId;
  /** The side the first card comes back from, when it was undone. */
  back: Side | 0;
  canUndo: boolean;
  onDecide: (item: Item, keep: boolean) => void;
  onUndo: () => void;
  onOpen: (item: Item) => void;
  /** What stands there once the pile is over. */
  children: ComponentChildren;
}

/**
 * The pile of cards. The first one follows the finger (or the mouse) and is thrown to a side by distance or by speed;
 * while it flies away the next one is already in play, so nobody waits for an animation. Only transforms move.
 */
export function Deck({ items, today, moment, back, canUndo, onDecide, onUndo, onOpen, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState<{ item: Item; side: Side }[]>([]);
  const [lesson, setLesson] = useState(!taught);
  const held = useRef<{ x: number; y: number; dx: number; at: number; speed: number; low: number; moved: boolean } | null>(null);
  const timers = useRef(new Set<number>());
  const top = items[0];
  /** Decided since the last drawing: quick answers go to the cards that follow, never twice to the same one. */
  const settled = useRef(new Set<string>());
  settled.current.clear();

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // an undone card comes back by the side it left
  useLayoutEffect(() => {
    if (back && top && !calm()) box.current!.querySelector(`[data-id="${CSS.escape(top.id)}"]`)?.animate([{ transform: out(back) }, { transform: 'none' }], { duration: cfg.outMs, easing: cssValue('--motion-ease') });
  }, [back, top?.id]);

  const learnt = () => {
    taught = true;
    setLesson(false);
  };
  const decide = (keep: boolean) => {
    const item = items.find((i) => !settled.current.has(i.id));
    if (!item) return;
    settled.current.add(item.id);
    learnt();
    const same = (g: { item: Item }) => g.item.id === item.id;
    setGone((v) => [...v.filter((g) => !same(g)), { item, side: keep ? 1 : -1 }]);
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      setGone((v) => v.filter((g) => !same(g)));
    }, cfg.outMs);
    timers.current.add(t);
    onDecide(item, keep);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.shiftKey || (e.target as Element).closest?.('input, select, textarea, dialog') || document.querySelector('dialog[open]')) return;
      const { top: from, bottom } = box.current!.getBoundingClientRect();
      if (bottom < 0 || from > innerHeight) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') onUndo();
      else if (e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      else decide(e.key === 'ArrowRight');
      e.preventDefault();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  type Touch = TargetedPointerEvent<HTMLElement>;
  const pull = (el: HTMLElement, dx: number, dy: number, low: number) => {
    el.style.transform = `translate(${dx}px, ${dy * 0.3}px) rotate(${dx * cfg.tilt * low}deg)`;
    el.style.setProperty('--scene-pull', String(dx / cfg.threshold));
  };
  const drop = (el: HTMLElement) => {
    held.current = null;
    el.classList.remove('is-held');
    el.style.transform = '';
    el.style.removeProperty('--scene-pull');
  };
  const down = (e: Touch) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { top: from, height } = e.currentTarget.getBoundingClientRect();
    // held by its lower half it leans the other way, like a real card
    held.current = { x: e.clientX, y: e.clientY, dx: 0, at: e.timeStamp, speed: 0, low: e.clientY > from + height * 0.6 ? -1 : 1, moved: false };
    learnt();
  };
  const move = (e: Touch) => {
    const h = held.current;
    if (!h) return;
    const dx = e.clientX - h.x;
    if (!h.moved && Math.abs(dx) < cfg.tap) return;
    if (!h.moved) e.currentTarget.classList.add('is-held');
    h.moved = true;
    h.speed = h.speed * 0.4 + ((dx - h.dx) / Math.max(1, e.timeStamp - h.at)) * 0.6;
    h.dx = dx;
    h.at = e.timeStamp;
    pull(e.currentTarget, dx, e.clientY - h.y, h.low);
  };
  const up = (e: Touch) => {
    const h = held.current;
    if (!h) return;
    const still = e.timeStamp - h.at > 90;
    const flicked = !still && Math.abs(h.speed) > cfg.flick && Math.sign(h.speed) === Math.sign(h.dx);
    const go = h.moved && (Math.abs(h.dx) > cfg.threshold || flicked);
    if (!go) {
      drop(e.currentTarget);
      if (!h.moved && top) onOpen(top);
      return;
    }
    held.current = null;
    e.currentTarget.classList.remove('is-held');
    decide(h.dx > 0);
  };

  const shown = [
    ...items
      .slice(0, 3)
      .map((item, i) => ({ item, i, side: 0 as Side | 0 }))
      .reverse(),
    ...gone.filter((g) => !items.slice(0, 3).some((i) => i.id === g.item.id)).map((g) => ({ ...g, i: 0 })),
  ];
  const d = T.deck;
  return (
    <>
    <div class="ex-pile" ref={box} role="group" aria-label={T.deck.label}>
      {shown.map(({ item, i, side }) => {
        const first = i === 0 && !side;
        return (
          <article
            key={item.id}
            data-id={item.id}
            class={`ex-card ex-card--${i}${side ? ' is-gone' : ''}${first && lesson ? ' is-lesson' : ''}`}
            style={side ? { transform: out(side), '--scene-pull': side } : undefined}
            aria-hidden={!first}
            onPointerDown={first ? down : undefined}
            onPointerMove={first ? move : undefined}
            onPointerUp={first ? up : undefined}
            onPointerCancel={first ? (e) => drop(e.currentTarget) : undefined}
          >
            <Face item={item} today={today} moment={moment} first={i === 0} />
            <span class="ex-stamp ex-stamp--keep" aria-hidden="true">
              {T.deck.keep}
            </span>
            <span class="ex-stamp ex-stamp--skip" aria-hidden="true">
              {T.deck.skip}
            </span>
          </article>
        );
      })}
      {!top && children}
    </div>
    <div class="ex-moves">
      <button type="button" class="hm-btn hm-btn--black" aria-label={d.skip} disabled={!top} onClick={() => decide(false)}>
        <Icon id="skip" />
        <span>{d.skip}</span>
      </button>
      <button type="button" class="hm-btn hm-btn--black" aria-label={d.undo} disabled={!canUndo} onClick={onUndo}>
        <Icon id="undo" />
      </button>
      <button type="button" class="hm-btn hm-btn--black ex-moves__more" disabled={!top} onClick={() => top && onOpen(top)}>
        {d.more}
      </button>
      <button type="button" class="hm-btn hm-btn--brand" aria-label={d.keep} disabled={!top} onClick={() => decide(true)}>
        <Icon id="heart" />
        <span>{d.keep}</span>
      </button>
    </div>
    </>
  );
}
