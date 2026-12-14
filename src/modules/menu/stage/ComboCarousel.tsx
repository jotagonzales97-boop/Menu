import { useEffect, useRef } from 'preact/hooks';

export interface ComboItem {
  id: string;
  name: string;
  price: string;
  img: string;
  /** Spoken label of its add button. */
  addLabel: string;
}

const ROTATE = 50;
const DEPTH = 100;

/**
 * Cover-flow strip of suggested products: photo, name and price with a + button. It scrolls with the
 * finger (native, snapping to the centre card); every card is tilted and pushed back by how far it is
 * from the middle, as in a cover-flow carousel. Layout offsets only (never screen rectangles), because
 * the whole sheet is drawn in perspective.
 */
export function ComboCarousel({ items, onAdd }: { items: ComboItem[]; onAdd: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const ids = items.map((i) => i.id).join('|');

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cards = [...el.querySelectorAll<HTMLElement>('.cb__card')];
    const dims = cards.map((c) => c.querySelector<HTMLElement>('.cb__dim'));
    let raf = 0;
    const paint = (): void => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const [i, c] of cards.entries()) {
        const d = (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth;
        const a = Math.min(1, Math.abs(d));
        const far = Math.min(Math.abs(d), 3);
        c.style.transform = `translateZ(${-far * DEPTH}px) rotateY(${Math.max(-1, Math.min(1, -d)) * ROTATE}deg) scale(${1 - a * 0.08})`;
        c.style.zIndex = String(10 - Math.round(far * 3));
        const dim = dims[i];
        if (dim) dim.style.opacity = String(Math.min(0.28, far * 0.14));
      }
    };
    const queue = (): void => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    el.addEventListener('scroll', queue, { passive: true });

    // a mouse cannot swipe: drag it by hand (touch keeps its own scrolling)
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    const down = (e: PointerEvent): void => {
      if (e.pointerType !== 'mouse') return;
      dragging = true;
      startX = e.clientX;
      startLeft = el.scrollLeft;
      el.style.scrollSnapType = 'none';
    };
    const move = (e: PointerEvent): void => {
      if (dragging) el.scrollLeft = startLeft - (e.clientX - startX);
    };
    const up = (): void => {
      if (!dragging) return;
      dragging = false;
      el.style.scrollSnapType = '';
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('scroll', queue);
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ids]);

  if (items.length === 0) return null;
  return (
    <div class="cb" ref={box}>
      <div class="cb__track">
        {items.map((it) => (
          <article class="cb__card" key={it.id}>
            <img class="cb__img" src={it.img} alt="" draggable={false} />
            <h4 class="cb__name">{it.name}</h4>
            <p class="cb__price">{it.price}</p>
            <button
              type="button"
              class="cb__add"
              aria-label={it.addLabel}
              onPointerDown={(e) => e.currentTarget.setAttribute('data-press', '')}
              onPointerUp={(e) => e.currentTarget.removeAttribute('data-press')}
              onPointerCancel={(e) => e.currentTarget.removeAttribute('data-press')}
              onPointerLeave={(e) => e.currentTarget.removeAttribute('data-press')}
              onClick={() => onAdd(it.id)}
            >
              +
            </button>
            <span class="cb__dim" aria-hidden="true" />
          </article>
        ))}
      </div>
    </div>
  );
}
