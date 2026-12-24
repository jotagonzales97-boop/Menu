import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { roam } from '@/config/roam';
import { sleep } from '@/config/sleep';
import { site as T } from '@/config/strings/site';
import { parseModel } from '@/core/intro/model';
import type { Bone } from '@/core/mascot/rig';
import type { Spot } from '@/core/mascot/roam';
import { dozedOff, sleepAt } from '@/core/mascot/sleep';
import type { RunnerStage } from './runner-scene';

/** The whole photo, in model units. */
const VIEW = { height: roam.view / sleep.size, floor: sleep.spot.y };

/** Once per visit she walks in; coming back to the page she is already asleep. */
let slept = false;

/**
 * The lodging photo opening and the mascot over it. Once the photo is on screen two plain leaves slide apart
 * to show it, and only then she comes in, to her bed; from then on she only breathes. The Zs are CSS.
 */
export function Sleeper() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(slept);

  useEffect(() => {
    const el = box.current!;
    const scene = el.parentElement!;
    let stage: RunnerStage | null = null;
    let frame = 0;
    let over = false;
    let visible = false;
    let loading = false;
    let spots: Spot[] = [];
    let bones: readonly Bone[] = [];
    /** Pixels per model unit. */
    let unit = 1;
    let elapsed = 0;
    let last = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // she does not set off until the photo is fully shown
    let shown = slept || still;

    const measure = () => {
      const { clientWidth: width, clientHeight: height } = scene;
      if (!stage || !height) return;
      unit = height / VIEW.height;
      stage.resize(width, height);
      // measured from her bed; the last hop ends on the cushion
      const start = -width * sleep.spot.x - unit * 1.6;
      spots = Array.from({ length: sleep.count + 1 }, (_, i) => ({ x: start * (1 - i / sleep.count), y: i === sleep.count ? -sleep.bed.seat * unit : 0, scale: 1 }));
    };

    const tick = (now: number) => {
      // while the leaves are still opening only her bed is there: she waits outside
      elapsed += last && shown ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (slept || still) elapsed = Math.max(elapsed, dozedOff(sleep, spots));
      const s = sleepAt(sleep, bones, spots, elapsed);
      const breath = still ? 0 : Math.sin((elapsed * Math.PI * 2) / sleep.breath);
      stage!.draw({ ...s, height: s.height - s.y / unit }, s.x / unit, breath);
      el.classList.toggle('is-asleep', s.asleep);
      if (s.asleep) slept = true;
      if (visible && shown && !(still && s.asleep)) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (stage && spots.length) frame = requestAnimationFrame(tick);
    };

    const load = () => {
      loading = true;
      void Promise.all([import('./runner-scene'), fetch(assets.intro.mascot).then((r) => r.arrayBuffer())])
        .then(([runner, data]) => {
          const model = parseModel(data);
          if (over || !model) return;
          bones = model.bones;
          stage = runner.createRunner(canvas.current!, model, VIEW, sleep.bed);
          measure();
          run();
        })
        // without WebGL the photo simply goes without her
        .catch(() => undefined);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        visible = entry!.isIntersecting;
        if (!visible) {
          cancelAnimationFrame(frame);
          return;
        }
        setOpen(true);
        if (!loading) load();
        else run();
      },
      { threshold: 0.5 },
    );
    watch.observe(scene);
    const opened = (e: TransitionEvent) => {
      if (shown || !(e.target as Element).classList.contains('hm-inn__leaf')) return;
      shown = true;
      if (visible) run();
    };
    scene.addEventListener('transitionend', opened);
    const resize = new ResizeObserver(() => {
      measure();
      run();
    });
    resize.observe(scene);

    return () => {
      over = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      scene.removeEventListener('transitionend', opened);
      resize.disconnect();
      stage?.dispose();
    };
  }, []);

  return (
    <>
      {['left', 'right'].map((side) => (
        <div key={side} class={`hm-inn__leaf hm-inn__leaf--${side}${open ? ' is-open' : ''}`} aria-hidden="true" />
      ))}
      <div class="hm-sleeper" ref={box} aria-hidden="true">
        <canvas ref={canvas} width="0" height="0" />
        {[0, 1, 2].map((i) => (
          <span key={i}>{T.inn.snore}</span>
        ))}
      </div>
    </>
  );
}
