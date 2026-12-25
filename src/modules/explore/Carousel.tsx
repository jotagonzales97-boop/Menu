import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import { Badge, Photo, Stars } from '@/shared/listings/Card';
import type { Item } from '@/shared/listings/show';

/** Fewer slides than this in one turn and a long swipe would reach the end before the loop jumps back. */
const MIN_TURN = 8;
/** Three turns: the visitor is always in the middle one, with a whole turn on each side. */
const TURNS = 3;

const two = (n: number): string => String(n).padStart(2, '0');

/**
 * An endless strip of places to drag, with a rolling counter and two cornered buttons. The swipe,
 * its momentum and the snapping are the browser's own scrolling; once it comes to rest the strip
 * jumps back a whole turn, so it never ends. A mouse drags it by hand.
 */
export function Carousel({ items, onOpen }: { items: Item[]; onOpen: (item: Item) => void }) {
  const n = items.length;
  const loop = n > 1;
  const turn = loop ? n * Math.ceil(MIN_TURN / n) : n;
  const slides = Array.from({ length: loop ? turn * TURNS : n }, (_, k) => k);
  const first = loop ? turn : 0;
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(first);
  const dragged = useRef(false);
  /** The slide a button is taking the strip to, while it is still on its way. */
  const aim = useRef<number | null>(null);

  /** Where the strip must be scrolled to for slide `k` to sit in its place. */
  const spot = (k: number): number => {
    const all = track.current!.children as HTMLCollectionOf<HTMLElement>;
    return all[k]!.offsetLeft - all[0]!.offsetLeft;
  };
  const nearest = (pos: number): number => slides.reduce((best, k) => (Math.abs(spot(k) - pos) < Math.abs(spot(best) - pos) ? k : best), 0);
  /** Back to the middle turn: the same picture, so the jump is not seen. */
  const recentre = (): void => {
    const el = track.current!;
    if (!loop) return;
    const size = spot(turn);
    if (el.scrollLeft < size - 1) el.scrollLeft += size;
    else if (el.scrollLeft >= size * 2 - 1) el.scrollLeft -= size;
    setAt(nearest(el.scrollLeft));
  };
  const go = (k: number): void => track.current!.scrollTo({ left: spot(k), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const step = (by: number): void => {
    // quick taps count one by one: the next starts from where the last one was heading
    let to = aim.current === null ? null : aim.current + by;
    if (to === null || to < 0 || to >= slides.length) {
      recentre();
      to = Math.min(slides.length - 1, Math.max(0, nearest(track.current!.scrollLeft) + by));
    }
    aim.current = to;
    go(to);
  };

  useLayoutEffect(() => {
    track.current!.scrollLeft = spot(first);
  }, []);

  useEffect(() => {
    const el = track.current!;
    let raf = 0;
    let idle: ReturnType<typeof setTimeout>;
    let held = false;
    let from = 0;
    let left = 0;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    const rest = (): void => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (held) return;
        aim.current = null;
        recentre();
      }, 140);
    };
    const onScroll = (): void => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          setAt(nearest(el.scrollLeft));
        });
      rest();
    };
    // the finger: only remember that it is on the strip, so no jump happens under it
    const touch = (): void => {
      held = true;
      aim.current = null;
    };
    const lift = (): void => {
      held = false;
      rest();
    };
    // the mouse: drag by hand, and let go towards where it was heading
    const down = (e: PointerEvent): void => {
      dragged.current = false;
      aim.current = null;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      recentre();
      held = true;
      from = lastX = e.clientX;
      left = el.scrollLeft;
      lastT = e.timeStamp;
      speed = 0;
    };
    const move = (e: PointerEvent): void => {
      if (!held || e.pointerType !== 'mouse') return;
      if (Math.abs(e.clientX - from) > 6) {
        dragged.current = true;
        el.dataset.drag = '';
      }
      speed = (e.clientX - lastX) / Math.max(1, e.timeStamp - lastT);
      lastX = e.clientX;
      lastT = e.timeStamp;
      el.scrollLeft = left - (e.clientX - from);
    };
    const up = (e: PointerEvent): void => {
      if (!held || e.pointerType !== 'mouse') return;
      held = false;
      const target = nearest(el.scrollLeft - speed * 180);
      delete el.dataset.drag;
      if (dragged.current) go(target);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('touchstart', touch, { passive: true });
    el.addEventListener('touchend', lift, { passive: true });
    el.addEventListener('touchcancel', lift, { passive: true });
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('touchstart', touch);
      el.removeEventListener('touchend', lift);
      el.removeEventListener('touchcancel', lift);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  const current = ((at % n) + n) % n;
  return (
    <div class="ex-cr" role="group" aria-roledescription="carousel" aria-label={T.slider.label}>
      <div class="ex-cr__side">
        <p class="ex-cr__count" aria-live="polite" aria-label={T.slider.position(current + 1, n)}>
          <span class="ex-cr__roll" aria-hidden="true">
            <span style={{ transform: `translateY(${-current}em)` }}>
              {items.map((it, i) => (
                <b key={it.id}>{two(i + 1)}</b>
              ))}
            </span>
          </span>
          <i aria-hidden="true" />
          <b aria-hidden="true">{two(n)}</b>
        </p>
        {loop && (
          <div class="ex-cr__nav">
            {[-1, 1].map((by) => (
              <button key={by} type="button" aria-label={by < 0 ? T.slider.prev : T.slider.next} onClick={() => step(by)}>
                <svg viewBox="0 0 17 12" width="17" height="12" aria-hidden="true">
                  <path fill="currentColor" d="M6.29 12 7.54 10.91 3.49 6.78H16.5V5.22H3.49L7.54 1.09 6.29 0 .5 6Z" />
                </svg>
                <span aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div class="ex-cr__track" ref={track}>
        {slides.map((k) => {
          const item = items[k % n]!;
          const real = k >= first && k < first + n;
          const wide = item.plan !== 'free';
          return (
            <div key={k} class={wide ? 'ex-cr__slide ex-cr__slide--wide' : 'ex-cr__slide'} data-on={k === at ? '' : undefined} aria-hidden={real ? undefined : true}>
              <button type="button" tabIndex={real ? 0 : -1} onFocus={() => go(k)} onClick={() => !dragged.current && (k === at ? onOpen(item) : go(k))}>
                <Photo item={item} />
                <span class="ex-cr__tag">{item.name}</span>
                <Badge item={item} />
                <span class="ex-cr__words">
                  <small>{item.kind}</small>
                  <span>{item.short}</span>
                  <Stars n={item.stars} />
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
