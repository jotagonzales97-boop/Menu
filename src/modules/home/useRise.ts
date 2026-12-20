import { guide as cfg } from '@/config/guide';
import { rise } from '@/core/guide/rise';
import { useEffect, useRef } from 'preact/hooks';

/**
 * Gives every `[data-rise]` element inside the node a `--scene-rise` from 0 to 1 that follows the scroll; the
 * number in the attribute is its place in the queue. The element itself must not move (its contents
 * do), so that measuring it stays steady. With reduced motion nothing is set and all is in place.
 */
export function useRise<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = [...node.querySelectorAll<HTMLElement>('[data-rise]')];
    let frame = 0;
    const update = () => {
      frame = 0;
      const tops = items.map((el) => el.getBoundingClientRect().top);
      items.forEach((el, i) => {
        const p = rise(tops[i] ?? 0, innerHeight, cfg.rise, Number(el.dataset.rise) * cfg.rise.stagger);
        el.style.setProperty('--scene-rise', p.toFixed(3));
      });
    };
    const ask = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, []);
  return ref;
}
