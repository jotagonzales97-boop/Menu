import { cssValue } from './zoom';

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A picture that goes from where it is to another place of the page, shrinking on its way, and lands there. */
export function fly(src: string, from: DOMRect, to: Element, ms = 700): void {
  const end = to.getBoundingClientRect();
  if (calm() || !src || !end.width || end.bottom < 0 || end.top > innerHeight) return;
  const el = new Image();
  el.src = src;
  el.alt = '';
  const size = Math.min(from.width, from.height) * 0.6;
  Object.assign(el.style, { position: 'fixed', zIndex: '60', left: '0', top: '0', width: `${size}px`, height: `${size}px`, objectFit: 'cover', pointerEvents: 'none' });
  document.body.append(el);
  const at = (x: number, y: number, scale: number, turn: number) => `translate(${x - size / 2}px, ${y - size / 2}px) scale(${scale}) rotate(${turn}deg)`;
  const a = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const b = { x: end.left + end.width / 2, y: end.top + end.height / 2 };
  const lift = Math.min(a.y, b.y) - 60;
  el.animate(
    [
      { transform: at(a.x, a.y, 1, 0), opacity: 0.9 },
      { transform: at((a.x + b.x) / 2, (lift + Math.min(a.y, b.y)) / 2, 0.55, 10), opacity: 1, offset: 0.45 },
      { transform: at(b.x, b.y, 56 / size, -4), opacity: 0.9 },
    ],
    { duration: ms, easing: cssValue('--motion-ease') },
  ).finished.then(
    () => el.remove(),
    () => el.remove(),
  );
}
