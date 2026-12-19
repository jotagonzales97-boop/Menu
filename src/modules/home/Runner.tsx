import { useEffect, useRef } from 'preact/hooks';
import { assets } from '@/config/assets';
import { roam } from '@/config/roam';
import { parseModel } from '@/core/intro/model';
import { arrival, roamAt, type Spot } from '@/core/mascot/roam';
import type { RunnerStage } from './runner-scene';

/** Once per visit she makes the trip; coming back to the page she is already running. */
let travelled = false;

/**
 * The mascot on the first screen. She is drawn in one canvas the size of her spot, which CSS carries (and
 * shrinks) along the way from the header logo, so the trip costs no more to draw than standing still.
 */
export function Runner({ entered }: { entered: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!entered) return;
    const el = canvas.current!;
    const page = el.parentElement!;
    let stage: RunnerStage | null = null;
    let frame = 0;
    let over = false;
    let visible = true;
    let spots: Spot[] = [];
    let side = 0;
    let floor = 1;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /** Reads where the logo cell and her spot are, and lays the hops between them. */
    const measure = () => {
      const logo = page.querySelector<HTMLElement>('.hm-header .hm-lettering');
      const spot = page.querySelector<HTMLElement>('.hm-stage');
      if (!logo || !spot || !stage) return;
      const origin = page.getBoundingClientRect();
      const a = logo.getBoundingClientRect();
      const b = spot.getBoundingClientRect();
      side = b.width;
      el.style.width = el.style.height = `${side}px`;
      stage.resize(side);
      // she sets off from her cell, the left sixth of the logo; the drawing fills it as it fills `cell` model units
      const small = a.height / ((roam.cell / roam.view) * side);
      const start: Spot = { x: a.left - origin.left + a.width * 0.095, y: a.bottom - origin.top - a.height * 0.14, scale: small };
      const end: Spot = { x: b.left - origin.left + b.width / 2, y: b.top - origin.top + b.height * roam.floor, scale: 1 };
      const path = origin.width < roam.narrowBelow ? roam.path.narrow : roam.path.wide;
      spots = [start, ...path.map(([x, k]) => ({ x: x! * origin.width, y: start.y + k! * (end.y - start.y), scale: small + k! * (1 - small) })), end];
    };

    let elapsed = 0;
    let last = 0;
    const tick = (now: number) => {
      // only the time she is on screen counts
      elapsed += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (travelled || still) elapsed = Math.max(elapsed, arrival(roam, spots) + 1);
      const s = roamAt(roam, spots, elapsed);
      if (elapsed >= arrival(roam, spots)) {
        travelled = true;
        page.classList.add('hm--landed');
      }
      stage!.draw(still ? { ...s, stretch: 1, bob: 0 } : s);
      // from the first drawing on she is the one on the canvas, not the picture in the cell
      page.classList.add('hm--out');
      el.style.transform = `translate(${s.x - (side * s.scale) / 2}px, ${s.y - side * floor * s.scale}px) scale(${s.scale})`;
      if (!still && visible) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (stage && spots.length) frame = requestAnimationFrame(tick);
    };

    const onResize = () => {
      measure();
      run();
    };
    const watch = new IntersectionObserver(([entry]) => {
      const now = entry!.isIntersecting;
      if (now === visible) return;
      visible = now;
      if (now) run();
      else cancelAnimationFrame(frame);
    });

    void Promise.all([import('./runner-scene'), fetch(assets.intro.mascot).then((r) => r.arrayBuffer())])
      .then(([scene, data]) => {
        const model = parseModel(data);
        if (over || !model) return;
        floor = scene.FLOOR;
        stage = scene.createRunner(el, model);
        measure();
        window.addEventListener('resize', onResize);
        const spot = page.querySelector('.hm-hero');
        if (spot) watch.observe(spot);
        run();
      })
      // without WebGL the page simply goes without her
      .catch(() => undefined);

    return () => {
      over = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      page.classList.remove('hm--out', 'hm--landed');
      window.removeEventListener('resize', onResize);
      stage?.dispose();
    };
  }, [entered]);

  return <canvas class="hm-runner" ref={canvas} aria-hidden="true" width="0" height="0" />;
}
