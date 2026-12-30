import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { shopText } from '@/config/strings/shop';
import { site as T } from '@/config/strings/site';
import { Title } from '@/shared/brand/Chrome';

/** Where one box lies, as a move that ends in the other: its centre, and how much bigger it is. */
const lift = (from: DOMRect, to: HTMLElement) => {
  const r = to.getBoundingClientRect();
  return `translate(${from.left + from.width / 2 - (r.left + r.width / 2)}px, ${from.top + from.height / 2 - (r.top + r.height / 2)}px) scale(${from.width / to.offsetWidth})`;
};

/** The things with the mark on them: a strip to slide sideways; the one touched flies to the middle and tells about itself. */
export function Merch() {
  const s = T.merch;
  const [at, setAt] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const cells = useRef<(HTMLElement | null)[]>([]);
  const big = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const item = at === null ? undefined : s.items[at];

  useLayoutEffect(() => {
    const from = at === null ? null : cells.current[at];
    const to = big.current;
    if (!from || !to || calm()) return;
    to.animate({ transform: [lift(from.getBoundingClientRect(), to), 'none'] }, { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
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
    const back = to.animate({ transform: ['none', lift(from.getBoundingClientRect(), to)] }, { duration: 420, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' });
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

  // the section stays on the screen while the page goes down, and the strip goes by at the same pace
  useEffect(() => {
    if (calm()) return;
    const box = section.current!;
    const view = pin.current!;
    const el = strip.current!;
    let frame = 0;
    let way = 0;
    const move = () => {
      frame = 0;
      el.scrollLeft = Math.min(1, Math.max(0, (Number(view.style.top.slice(0, -2)) - box.getBoundingClientRect().top) / way)) * (el.scrollWidth - el.clientWidth);
    };
    const on = () => {
      frame ||= requestAnimationFrame(move);
    };
    const measure = () => {
      way = (el.scrollWidth - el.clientWidth) * 1.4 || 1;
      // taller than the screen: it stops with its foot at the foot of the screen
      view.style.top = `${Math.min(0, innerHeight - view.offsetHeight)}px`;
      box.style.height = `${view.offsetHeight + way}px`;
      on();
    };
    const size = new ResizeObserver(measure);
    size.observe(view);
    addEventListener('scroll', on, { passive: true });
    return () => {
      size.disconnect();
      removeEventListener('scroll', on);
      cancelAnimationFrame(frame);
    };
  }, []);

  const slide = (way: number) => strip.current?.scrollBy({ left: way * strip.current.clientWidth * 0.7 });

  return (
    <section class="hm-section hm-merch" aria-labelledby="merch-title" ref={section}>
      <div class="hm-merch__pin" ref={pin}>
      <div class="hm-wrap hm-merch__head">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title" id="merch-title">
          <Title a={s.title} b={s.accent} />
        </h2>
        <p class="hm-text">{s.text}</p>
        <a class="hm-btn hm-btn--brand hm-merch__all" href="/tienda">
          {shopText.open}
        </a>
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
      {calm() && (
        <div class="hm-wrap hm-merch__arrows">
          <button type="button" class="hm-btn hm-btn--black" aria-label={s.prev} onClick={() => slide(-1)}>
            {'\u2190'}
          </button>
          <button type="button" class="hm-btn hm-btn--black" aria-label={s.next} onClick={() => slide(1)}>
            {'\u2192'}
          </button>
        </div>
      )}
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
