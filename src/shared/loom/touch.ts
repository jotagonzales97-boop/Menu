import { loom } from '@/config/loom';
import { wave } from '@/core/loom/cloth';
import { calm } from '@/shared/anim/fly';

/**
 * One pair of ears for the whole site: what is woven answers from where it is touched with a wave of light stitches,
 * its creatures walk a little and its icon plays. There is a single canvas, lent to whoever is being touched, so a
 * hundred buttons cost the same as one, and nothing runs while nobody touches anything.
 */
const lent = document.createElement('canvas');
lent.className = 'lm-wave';
lent.setAttribute('aria-hidden', 'true');
const ctx = lent.getContext('2d')!;
let frame = 0;

/** The colour that lights up on a cloth, by the colour of its ground (as canvas writes it, always the same way). */
const plain = (color: string): string => {
  ctx.fillStyle = color;
  return String(ctx.fillStyle);
};
const sparks = new Map(Object.values(loom.cloths).map((c) => [plain(c.ground), c.spark]));

/** A phone that saves data, or with very little memory, does without the show. */
const weak = (): boolean => {
  const n = navigator as { connection?: { saveData?: boolean }; deviceMemory?: number };
  return !!n.connection?.saveData || (n.deviceMemory ?? 8) <= 2;
};

const woven = (el: Element | null | undefined): el is HTMLElement => !!el && getComputedStyle(el).backgroundImage.startsWith('url("data:image/svg');

function ripple(el: HTMLElement, x: number, y: number): void {
  const css = getComputedStyle(el);
  const [w, h] = [el.offsetWidth, el.offsetHeight];
  const cell = loom.cell + 1;
  cancelAnimationFrame(frame);
  if (css.position === 'static') el.style.position = 'relative';
  el.style.isolation = 'isolate';
  lent.width = w;
  lent.height = h;
  lent.style.borderRadius = css.borderRadius;
  el.append(lent);
  const [cols, rows] = [Math.ceil(w / cell), Math.ceil(h / cell)];
  const reach = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y)) || 1;
  const from = performance.now();
  const draw = (now: number) => {
    const t = (now - from) / loom.wave;
    ctx.clearRect(0, 0, w, h);
    if (t >= 1 || !el.isConnected) return lent.remove();
    ctx.fillStyle = sparks.get(plain(css.backgroundColor)) ?? loom.cloths.dark.spark;
    for (let r = 0; r < rows; r++) {
      // stitches of a loom, not a disc of light: one of every two, and some missing
      for (let c = r % 2; c < cols; c += 2) {
        if ((c * 7 + r * 13) % 5 > 2) continue;
        const k = wave(Math.hypot(c * cell - x, r * cell - y) / reach, t);
        if (k) ctx.fillRect(c * cell, r * cell, cell * k, cell - 1);
      }
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
}

const gone = new WeakMap<HTMLElement, { x: number; busy: boolean }>();
/** The creatures go on from where they stopped. */
function walk(el: HTMLElement): void {
  const w = gone.get(el) ?? { x: 0, busy: false };
  if (w.busy || !getComputedStyle(el).backgroundRepeat.includes('repeat-x')) return;
  const at = (x: number) => `0 0, ${-x}px 50%`;
  const to = w.x + loom.steps * loom.cell;
  gone.set(el, { x: to, busy: true });
  const run = el.animate({ backgroundPosition: [at(w.x), at(to)] }, { duration: loom.walk, easing: `steps(${loom.steps})` });
  const rest = () => {
    el.style.backgroundPosition = at(to);
    gone.set(el, { x: to, busy: false });
  };
  run.finished.then(rest, rest);
}

const timers = new WeakMap<Element, number>();
/** An icon plays once. */
function play(svg: Element | null): void {
  if (!svg) return;
  clearTimeout(timers.get(svg));
  svg.removeAttribute('data-play');
  svg.getBoundingClientRect();
  svg.setAttribute('data-play', '');
  timers.set(svg, window.setTimeout(() => svg.removeAttribute('data-play'), 1300));
}

const handle = (e: Event): HTMLElement | null => (e.target as Element).closest?.<HTMLElement>('button, a, summary, label') ?? null;

addEventListener(
  'pointerdown',
  (e) => {
    const el = handle(e);
    if (!el || calm() || (el as HTMLButtonElement).disabled) return;
    play(el.querySelector('.ls-icon'));
    if (weak() || !woven(el)) return;
    const box = el.getBoundingClientRect();
    ripple(el, e.clientX - box.left, e.clientY - box.top);
    walk(el);
  },
  { passive: true },
);
addEventListener(
  'pointerover',
  (e) => {
    const el = e.pointerType === 'mouse' ? handle(e) : null;
    // only on the way in, not between its own parts
    if (!el || calm() || el.contains(e.relatedTarget as Node | null)) return;
    play(el.querySelector('.ls-icon'));
    if (!weak() && woven(el)) walk(el);
  },
  { passive: true },
);
