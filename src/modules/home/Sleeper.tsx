import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { sleep } from '@/config/sleep';
import { site as T } from '@/config/strings/site';
import { parseRoom } from '@/core/home/room';
import { parseModel } from '@/core/intro/model';
import type { Bone } from '@/core/mascot/rig';
import type { Spot } from '@/core/mascot/roam';
import { dozedOff, sleepAt } from '@/core/mascot/sleep';
import type { RoomStage } from './room-scene';

const get = (url: string): Promise<ArrayBuffer> => fetch(url).then((r) => r.arrayBuffer());

/** Once per visit she walks in; coming back to the page she is already asleep. */
let slept = false;

/**
 * The living room of the lodging, in 3D over its photo, behind two plain leaves that slide apart once it is ready.
 * Only then she comes in, to her bed on the floor; as she falls asleep the lights go down and from then on she only
 * breathes. Without WebGL the photo stays. The Zs are CSS.
 */
export function Sleeper() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(slept);

  useEffect(() => {
    const el = box.current!;
    const scene = el.parentElement!;
    let stage: RoomStage | null = null;
    let frame = 0;
    let over = false;
    let visible = false;
    let loading = false;
    let ready = false;
    let spots: Spot[] = [];
    let bones: readonly Bone[] = [];
    let elapsed = 0;
    let last = 0;
    /** Where the pointer asks the viewer to be, and where the viewer is by now. */
    const ask = { x: 0, y: 0 };
    const sway = { x: 0, y: 0 };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = matchMedia('(hover: none)').matches;
    // she does not set off until the room is fully shown
    let shown = slept || still;

    /** From outside the picture to the edge of her bed in even hops, and a longer one into it (model units). */
    const route = (way: number): Spot[] => {
      const far = way + sleep.room.outside - sleep.leap;
      const hops = Math.max(1, Math.round(far / sleep.hop));
      const floor = Array.from({ length: hops + 1 }, (_, i) => ({ x: -sleep.leap - far * (1 - i / hops), y: 0, scale: 1 }));
      return [...floor, { x: 0, y: -sleep.bed.seat, scale: 1 }];
    };

    const measure = () => {
      if (scene.clientHeight) stage?.resize(scene.clientWidth, scene.clientHeight);
    };

    const tick = (now: number) => {
      // while the leaves are still opening only her bed is there: she waits outside
      const passed = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (shown) elapsed += passed;
      if (slept || still) elapsed = Math.max(elapsed, dozedOff(sleep, spots));
      const s = sleepAt(sleep, bones, spots, elapsed);
      const breath = still ? 0 : Math.sin((elapsed * Math.PI * 2) / sleep.breath);
      if (touch && !still) ask.x = Math.sin((elapsed * Math.PI * 2) / sleep.room.sway.takes);
      for (const way of ['x', 'y'] as const) sway[way] += (ask[way] - sway[way]) * Math.min(1, passed * 3);
      stage!.draw(s, breath, sway);
      if (s.asleep) {
        const { x, y } = stage!.snore();
        for (const z of el.querySelectorAll('span')) Object.assign(z.style, { left: `${(x * 100).toFixed(1)}%`, top: `${(y * 100).toFixed(1)}%` });
        slept = true;
      }
      el.classList.toggle('is-asleep', s.asleep);
      if (visible && !(still && s.asleep)) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (stage) frame = requestAnimationFrame(tick);
    };
    /** The room is there, or it will not be: either way the leaves can open. */
    const reveal = () => {
      ready = true;
      if (visible && !over) setOpen(true);
    };

    const load = () => {
      loading = true;
      void Promise.all([import('./room-scene'), get(assets.intro.mascot), get(assets.room.mesh)])
        .then(async ([make, data, walls]) => {
          const model = parseModel(data);
          const room = parseRoom(walls);
          if (over || !model || !room) return;
          const made = await make.createRoom(canvas.current!, model, room, assets.room.light);
          if (over) {
            made.dispose();
            return;
          }
          stage = made;
          bones = model.bones;
          spots = route(made.way);
          measure();
          el.classList.add('is-ready');
          run();
        })
        .catch(() => undefined)
        .finally(reveal);
    };
    const near = new IntersectionObserver(([entry]) => entry!.isIntersecting && !loading && load(), { rootMargin: '100% 0px' });
    near.observe(scene);
    const watch = new IntersectionObserver(
      ([entry]) => {
        visible = entry!.isIntersecting;
        cancelAnimationFrame(frame);
        if (!visible) return;
        if (ready) setOpen(true);
        run();
      },
      { threshold: 0.35 },
    );
    watch.observe(scene);
    const opened = (e: TransitionEvent) => {
      if (shown || !(e.target as Element).classList.contains('hm-inn__leaf')) return;
      shown = true;
    };
    scene.addEventListener('transitionend', opened);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || still) return;
      const at = scene.getBoundingClientRect();
      ask.x = ((e.clientX - at.left) / at.width) * 2 - 1;
      ask.y = 1 - ((e.clientY - at.top) / at.height) * 2;
    };
    const leave = () => Object.assign(ask, { x: 0, y: 0 });
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerleave', leave);
    const resize = new ResizeObserver(() => {
      measure();
      if (visible || still) run();
    });
    resize.observe(scene);

    return () => {
      over = true;
      cancelAnimationFrame(frame);
      near.disconnect();
      watch.disconnect();
      scene.removeEventListener('transitionend', opened);
      scene.removeEventListener('pointermove', move);
      scene.removeEventListener('pointerleave', leave);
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
