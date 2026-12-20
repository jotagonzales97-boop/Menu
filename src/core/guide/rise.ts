/** How something comes up into place while the page is scrolled. */
export interface Rise {
  /** It starts when its top passes this height of the screen (share of it, from the top). */
  from: number;
  /** The scroll it takes to arrive, as a share of the screen height. */
  span: number;
}

/**
 * 0 (still below) to 1 (in place) for something whose top is at `top` pixels on a screen `viewport`
 * pixels high. `delay` (0 to 1) makes it set off later and still arrive at the same time, so that
 * neighbours side by side follow each other. It slows down as it arrives.
 */
export function rise(top: number, viewport: number, { from, span }: Rise, delay = 0): number {
  const raw = (viewport * from - top) / (viewport * span);
  const late = Math.min(Math.max((raw - delay) / (1 - delay), 0), 1);
  return 1 - (1 - late) ** 2;
}
