/* Where a scroll-driven scene is. Everything goes from 0 to 1. */

const clamp = (x: number) => Math.min(Math.max(x, 0), 1);

/** How much of a pinned scene has been scrolled: `top` is the section's top on screen, in pixels. */
export const scrolled = (top: number, height: number, viewport: number): number =>
  height > viewport ? clamp(-top / (height - viewport)) : 1;

/** One move inside it: waits until `p` reaches `start`, takes `length`, and slows down as it arrives. */
export const step = (p: number, start: number, length: number): number => 1 - (1 - clamp((p - start) / length)) ** 2;
