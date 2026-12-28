import type { ComponentChildren, TargetedPointerEvent } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { explore, type MomentId } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { shut } from '@/core/listings/week';
import { calm, fly } from '@/shared/anim/fly';
import { cssValue } from '@/shared/anim/zoom';
import { Badge, Credit, Menu, Stars } from './Card';
import { Icon, type IconId } from './Icon';
import { dayName, howLong, type Item } from './show';
import { GoButton } from './Way';
import './deck.css';

type Side = -1 | 1;

const cfg = explore.swipe;
const d = T.deck;
/** Where a card ends when it leaves: past the edge of any screen, turned the way it was thrown. */
const out = (side: Side): string => `translate(calc(${side * 50}vw + ${side * 70}%), 6%) rotate(${side * 20}deg)`;

/** The first card shows how it is done, until somebody touches one. */
let taught = false;

/** The front: the picture, and enough to say yes or no at a glance. */
function Front({ item, today, moment, first }: { item: Item; today: string; moment?: MomentId; first: boolean }) {
  const chips = (
    [
      ['week', item.day && howLong(item.day, today)],
      ['coin', item.from ? d.from(item.from) : item.facts.price],
      ['clock', moment && item.moments.includes(moment) ? T.card.now : item.facts.lasts],
    ] as [IconId, string | undefined][]
  ).filter(([, text]) => text);
  const group = item.meal ? 'eat' : 'see';
  return (
    <div class="dk-front">
      {item.tall ? <img src={item.tall} alt="" decoding="async" fetchpriority={first ? 'high' : 'low'} draggable={false} style={{ objectPosition: item.focus }} /> : <img class="dk-front__tile" src={item.tile} alt="" draggable={false} />}
      {item.day ? (
        <span class="dk-flag" aria-hidden="true">
          <b>{dayName(item.day).split(' ')[0]}</b>
          {dayName(item.day).split(' ')[1]}
        </span>
      ) : (
        item.rank > 0 && (
          <span class="dk-flag">
            <small>{d.rank}</small>
            <b>{item.rank}</b>
            <small>{d.of[group]}</small>
          </span>
        )
      )}
      <Badge item={item} />
      <div class="dk-words">
        <span class="dk-kind">{item.kind}</span>
        <h3>{item.name}</h3>
        <Stars n={item.stars} />
        <p>{item.short}</p>
        {chips.length > 0 && (
          <ul>
            {chips.map(([icon, text]) => (
              <li key={icon} class={icon === 'coin' ? 'is-price' : ''}>
                <Icon id={icon} /> {text}
              </li>
            ))}
          </ul>
        )}
        <div class="dk-foot">
          <span class="dk-tap">
            <Icon id="turn" /> {d.tap}
          </span>
          {item.query && <GoButton place={item} hidden={!first} />}
        </div>
      </div>
    </div>
  );
}

/** The back: what one needs to know to go. */
function Back({ item, today, onOpen, onGo }: { item: Item; today: string; onOpen: () => void; onGo: () => void }) {
  const f = item.facts;
  const closed = shut(item, item.day || today);
  const rows = (
    [
      ['coin', f.price],
      ['clock', f.hours],
      ['pin', item.address || f.way],
      ['week', item.day && `${dayName(item.day)}, ${howLong(item.day, today).toLowerCase()}`],
    ] as [IconId, string | undefined][]
  ).filter(([, text]) => text);
  return (
    <div class="dk-back__in">
      <span class="dk-kind">{item.kind}</span>
      <h3>{item.name}</h3>
      {!item.day && item.closed.length > 0 && <strong class={`dk-open${closed ? ' is-shut' : ''}`}>{closed ? d.shut : d.opens}</strong>}
      {item.query && <GoButton place={item} cls="dk-way" onGo={onGo} />}
      {rows.length > 0 ? (
        <ul class="dk-facts">
          {rows.map(([icon, text]) => (
            <li key={icon} class={icon === 'coin' ? 'is-price' : ''}>
              <Icon id={icon} /> <span>{text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{item.story || item.short}</p>
      )}
      <Menu item={item} />
      {f.tip && <p class="dk-tip">{f.tip}</p>}
      <div class="dk-links">
        <button type="button" onClick={onOpen}>
          {d.all}
        </button>
      </div>
      <Credit item={item} />
    </div>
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
  /** The visitor went on to the map from the card. */
  onGo: (item: Item) => void;
  /** What stands there once the pile is over. */
  children: ComponentChildren;
}

/**
 * The pile of cards. The first one follows the finger (or the mouse) and is thrown to a side by distance or by speed;
 * touched, it turns over and tells the price, the hours and the address. While it flies away the next one is already in
 * play, so nobody waits for an animation. Until somebody touches one, the first card shows all this by itself: it turns
 * over, comes back and leans to both sides. Only transforms and opacities move.
 */
export function Deck({ items, today, moment, back, canUndo, onDecide, onUndo, onOpen, onGo, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState<{ item: Item; side: Side }[]>([]);
  const [turned, setTurned] = useState('');
  const [lesson, setLesson] = useState<'' | 'tap' | 'sway'>('');
  const held = useRef<{ x: number; y: number; dx: number; at: number; speed: number; low: number; moved: boolean } | null>(null);
  const timers = useRef(new Set<number>());
  const top = items[0];
  /** Decided since the last drawing: quick answers go to the cards that follow, never twice to the same one. */
  const settled = useRef(new Set<string>());
  settled.current.clear();

  const later = (ms: number, then: () => void) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      then();
    }, ms);
    timers.current.add(t);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // the lesson, once the pile is well in sight
  const id = top?.id;
  useEffect(() => {
    if (taught || !id) return;
    let steps: number[] = [];
    const say = (ms: number, then: () => void) => steps.push(window.setTimeout(() => !taught && then(), ms));
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry!.isIntersecting) return;
        watch.disconnect();
        const quiet = calm();
        say(900, () => setLesson('tap'));
        say(1500, () => setTurned(id));
        say(4300, () => {
          setTurned('');
          setLesson('');
        });
        if (!quiet) {
          say(5200, () => setLesson('sway'));
          say(8200, () => setLesson(''));
        }
      },
      { threshold: 0.7 },
    );
    watch.observe(box.current!);
    return () => {
      watch.disconnect();
      steps.forEach(clearTimeout);
      steps = [];
    };
  }, [id]);

  const learnt = () => {
    if (taught) return;
    taught = true;
    setLesson('');
  };

  // an undone card comes back by the side it left
  useLayoutEffect(() => {
    if (back && top && !calm()) box.current!.querySelector(`[data-id="${CSS.escape(top.id)}"]`)?.animate([{ transform: out(back) }, { transform: 'none' }], { duration: cfg.outMs, easing: cssValue('--motion-ease') });
  }, [back, id]);

  const decide = (keep: boolean) => {
    const item = items.find((i) => !settled.current.has(i.id));
    if (!item) return;
    settled.current.add(item.id);
    learnt();
    setTurned('');
    const list = keep && [...document.querySelectorAll('[data-list]')].find((el) => el.getBoundingClientRect().width > 0);
    if (list) fly(item.photo || item.tile, box.current!.getBoundingClientRect(), list);
    const same = (g: { item: Item }) => g.item.id === item.id;
    setGone((v) => [...v.filter((g) => !same(g)), { item, side: keep ? 1 : -1 }]);
    later(cfg.outMs, () => setGone((v) => v.filter((g) => !same(g))));
    onDecide(item, keep);
  };
  const turn = () => {
    learnt();
    if (top) setTurned((t) => (t === top.id ? '' : top.id));
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.shiftKey || (e.target as Element).closest?.('input, select, textarea, dialog') || document.querySelector('dialog[open]')) return;
      const { top: from, bottom } = box.current!.getBoundingClientRect();
      const middle = (from + bottom) / 2;
      if (middle < 0 || middle > innerHeight) return;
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
    el.style.setProperty('--scene-pull', String(Math.max(-1, Math.min(1, dx / cfg.threshold))));
  };
  const drop = (el: HTMLElement) => {
    held.current = null;
    el.classList.remove('is-held');
    el.style.transform = '';
    el.style.removeProperty('--scene-pull');
  };
  const down = (e: Touch) => {
    if (e.button !== 0 || (e.target as Element).closest('a, button')) return;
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
      if (!h.moved && Math.abs(e.clientY - h.y) < cfg.tap) turn();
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
  const open = turned === id;
  return (
    <>
      <div class="dk-pile" ref={box} role="group" aria-label={d.label}>
        {shown.map(({ item, i, side }) => {
          const first = i === 0 && !side;
          return (
            <article
              key={item.id}
              data-id={item.id}
              class={`dk-card dk-card--${i}${side ? ' is-gone' : ''}${first && lesson === 'sway' ? ' is-lesson' : ''}`}
              style={side ? { transform: out(side), '--scene-pull': side } : undefined}
              aria-hidden={!first}
              onPointerDown={first ? down : undefined}
              onPointerMove={first ? move : undefined}
              onPointerUp={first ? up : undefined}
              onPointerCancel={first ? (e) => drop(e.currentTarget) : undefined}
            >
              <div class={`dk-turn${first && open ? ' is-turned' : ''}`}>
                <Front item={item} today={today} moment={moment} first={i === 0} />
                {first && (
                  <div class="dk-back" inert={!open}>
                    <Back item={item} today={today} onOpen={() => onOpen(item)} onGo={() => onGo(item)} />
                  </div>
                )}
              </div>
              <span class="dk-stamp dk-stamp--keep" aria-hidden="true">
                <Icon id="heart" /> {d.yes}
              </span>
              <span class="dk-stamp dk-stamp--skip" aria-hidden="true">
                {d.no}
              </span>
              {first && lesson === 'tap' && <i class="dk-finger" aria-hidden="true" />}
            </article>
          );
        })}
        {!top && children}
      </div>
      <div class="dk-moves">
        <button type="button" class="dk-move dk-move--skip" disabled={!top} onClick={() => decide(false)}>
          <Icon id="skip" /> {d.skip}
        </button>
        <button type="button" class="dk-move dk-move--small" aria-label={d.undo} title={d.undo} disabled={!canUndo} onClick={onUndo}>
          <Icon id="undo" />
        </button>
        <button type="button" class="dk-move dk-move--small" aria-label={open ? d.front : d.turn} title={open ? d.front : d.turn} aria-pressed={open} disabled={!top} onClick={turn}>
          <Icon id="turn" />
        </button>
        <button type="button" class="dk-move dk-move--keep" disabled={!top} onClick={() => decide(true)}>
          <Icon id="heart" /> {d.keep}
        </button>
      </div>
    </>
  );
}
