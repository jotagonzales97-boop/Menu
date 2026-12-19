import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';

/** A row of cards that slides sideways, with a button at each end for the pointer. */
export function Row({ children, previous, next }: { children: ComponentChildren; previous: string; next: string }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (way: 1 | -1) => {
    const el = track.current!;
    const card = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: way * ((card?.offsetWidth ?? el.clientWidth) + 24), behavior: 'smooth' });
  };
  return (
    <div class="hm-wrap gd-row">
      <button type="button" class="hm-btn hm-btn--brand gd-row__arrow" aria-label={previous} onClick={() => move(-1)}>
        {'\u2039'}
      </button>
      <div class="gd-row__track" ref={track}>
        {children}
      </div>
      <button type="button" class="hm-btn hm-btn--brand gd-row__arrow gd-row__arrow--next" aria-label={next} onClick={() => move(1)}>
        {'\u203a'}
      </button>
    </div>
  );
}
