import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { intro } from '@/config/intro';
import { site as T } from '@/config/strings/site';
import { parseModel } from '@/core/intro/model';
import type { IntroStage } from './scene';
import './intro.css';

/** Side of the white square before it grows (intro.css). */
const FLASH_PX = 48;

/** Once per visit: coming back to the home page inside the site does not play it again. */
let played = false;

/**
 * The entrance: black screen, the brand container, the mascot hopping out into the camera and the page behind.
 * A tap (or a key) skips it, whoever asked their device for less motion never gets it, and any failure to load or draw simply goes to the page.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  // somebody who came for a part of the page goes straight to it
  const [open, setOpen] = useState(() => !played && !location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let stage: IntroStage | null = null;
    let frame = 0;
    let over = false;
    const close = () => {
      played = true;
      setOpen(false);
    };
    const resize = () => stage?.resize(window.innerWidth, window.innerHeight);
    document.documentElement.classList.add('intro-on');
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', close);

    void Promise.all([import('./scene'), fetch(assets.intro.mascot).then((r) => r.arrayBuffer())])
      .then(([scene, data]) => {
        const model = parseModel(data);
        if (over) return;
        if (!model || !canvas.current) return close();
        stage = scene.createStage(canvas.current, model);
        resize();
        let start = 0;
        const tick = (now: number) => {
          // skipped: already off the page, a moment before this loop is stopped
          if (!flash.current || !box.current) return;
          start ||= now;
          const t = (now - start) / 1000;
          const look = stage!.draw(t);
          // the white is the square of her eye, growing until it covers the screen
          const reach = (2.6 * Math.max(window.innerWidth, window.innerHeight)) / FLASH_PX;
          const white = flash.current.style;
          white.opacity = String(Math.min(1, look.flash * 5));
          white.transform = `translate(${look.x * window.innerWidth}px, ${look.y * window.innerHeight}px) scale(${1 + reach * look.flash ** 2})`;
          // under the white the black goes away, so the page comes through the white and not through black
          box.current.classList.toggle('intro--white', look.flash >= 1);
          box.current.style.opacity = String(look.opacity);
          if (t >= intro.finale.end) close();
          else frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      })
      .catch(close);

    return () => {
      over = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', close);
      document.documentElement.classList.remove('intro-on');
      stage?.dispose();
    };
  }, [open]);

  useEffect(() => {
    if (!open) onDone();
  }, [open]);

  if (!open) return null;
  return (
    <div
      class="intro"
      ref={box}
      role="button"
      aria-label={T.intro.skip}
      onClick={() => {
        played = true;
        setOpen(false);
      }}
    >
      <canvas ref={canvas} />
      <div class="intro__flash" ref={flash} />
    </div>
  );
}
