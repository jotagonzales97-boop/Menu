import { useEffect, useRef } from 'preact/hooks';
import { assets } from '@/config/assets';
import { roam } from '@/config/roam';
import { parseModel } from '@/core/intro/model';
import type { Bone } from '@/core/mascot/rig';
import { arrival, roamAt, type Ring, type Spot } from '@/core/mascot/roam';
import type { RunnerStage } from './runner-scene';

const VIEW = { height: roam.view, floor: 0.85 };

/** Once per visit she makes the trip; coming back to the page she is already on her rounds. */
let travelled = false;

/**
 * The mascot on the first screen. She is drawn in one canvas just big enough for her, which CSS carries (and
 * shrinks) along the way from the header logo and then round the photos, passing under them on the far side.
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
    let ring: Ring = { x: 0, y: 0 };
    let bones: readonly Bone[] = [];
    let side = 0;
    let cfg: typeof roam = roam;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /** Reads where the logo cell and her spot are, and lays the hops between them. */
    const measure = () => {
      const logo = page.querySelector<HTMLElement>('.hm-header .hm-lettering');
      const spot = page.querySelector<HTMLElement>('.hm-stage');
      if (!logo || !spot || !stage) return;
      const origin = page.getBoundingClientRect();
      const a = logo.getBoundingClientRect();
      const b = spot.getBoundingClientRect();
      const narrow = origin.width < roam.narrowBelow;
      cfg = narrow ? roam : { ...roam, lap: { ...roam.lap, ...roam.wideLap } };
      side = b.width * (narrow ? roam.size.narrow : roam.size.wide);
      el.style.width = el.style.height = `${side}px`;
      stage.resize(side, side);
      // she sets off from her cell, the left sixth of the logo; the drawing fills it as it fills `cell` model units
      const small = a.height / ((roam.cell / roam.view) * side);
      const start: Spot = { x: a.left - origin.left + a.width * 0.095, y: a.bottom - origin.top - a.height * 0.14, scale: small };
      // on a phone the portals slide under her and she keeps to the middle of the screen
      const end: Spot = { x: narrow ? origin.width / 2 : b.left - origin.left + b.width / 2, y: b.top - origin.top + b.height * roam.floor, scale: 1 };
      const path = narrow ? roam.path.narrow : roam.path.wide;
      spots = [start, ...path.map(([x, k]) => ({ x: x! * origin.width, y: start.y + k! * (end.y - start.y), scale: small + k! * (1 - small) })), end];
      // never so wide that she leaves the screen
      ring = { x: Math.min(b.width * cfg.lap.x, (origin.width - side * 0.8) / 2), y: b.width * cfg.lap.y };
    };

    let elapsed = 0;
    let last = 0;
    const tick = (now: number) => {
      // only the time she is on screen counts
      elapsed += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      // back on the page, or with motion turned down, she is already there (sitting, if she is not to move)
      if (travelled || still) elapsed = Math.max(elapsed, arrival(roam, spots) + (still ? cfg.lap.takes + cfg.stop.takes / 2 : 0));
      const s = roamAt(cfg, bones, spots, ring, elapsed);
      if (elapsed >= arrival(roam, spots)) {
        travelled = true;
        page.classList.add('hm--landed');
      }
      stage!.draw(s);
      el.classList.toggle('is-behind', s.behind);
      // from the first drawing on she is the one on the canvas, not the picture in the cell
      page.classList.add('hm--out');
      el.style.transform = `translate(${s.x - (side * s.scale) / 2}px, ${s.y - side * VIEW.floor * s.scale}px) scale(${s.scale})`;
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
        bones = model.bones;
        stage = scene.createRunner(el, model, VIEW);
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
