import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { reel } from '@/config/reel';
import { shuffled } from '@/core/home/deck';

/** The two beside it stand still: they are not repeated here. */
const views = assets.sucre.filter((_, i) => !home.sides.includes(i));

/** Photos of Sucre passing quickly in random order, a new order every round. */
export function Reel() {
  const box = useRef<HTMLDivElement>(null);
  const [{ now, before }, setShown] = useState(() => ({ now: Math.floor(Math.random() * views.length), before: -1 }));

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let deck: number[] = [];
    let current = now;
    let visible = true;
    const watch = new IntersectionObserver(([entry]) => (visible = entry!.isIntersecting));
    watch.observe(box.current!);
    const timer = window.setInterval(() => {
      if (!visible || document.hidden) return;
      if (!deck.length) deck = shuffled(views.length, current, Math.random);
      // a photo still on its way down is not shown: the one on screen stays a little longer
      const img = box.current!.children[deck[0]!] as HTMLImageElement;
      if (!img.complete) return;
      const next = deck.shift()!;
      const previous = current;
      current = next;
      setShown({ now: next, before: previous });
    }, reel.every);
    return () => {
      window.clearInterval(timer);
      watch.disconnect();
    };
  }, []);

  return (
    <div class="hm-reel" ref={box}>
      {views.map((src, i) => (
        <img key={src} src={src} alt="" style={{ animationDuration: `${reel.fade}ms` }} class={i === now ? 'is-now' : i === before ? 'is-before' : undefined} />
      ))}
    </div>
  );
}
