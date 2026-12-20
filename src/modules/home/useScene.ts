import { guide } from '@/config/guide';
import { scrolled, step } from '@/core/guide/scene';
import { useEffect, useRef } from 'preact/hooks';

/**
 * Plays the doors with the scroll. The section gets `is-live` (tall, its scene pinned to the screen)
 * and, as it is scrolled: `[data-head]` shows in the middle and then goes up to its place
 * (`--scene-in`, `--scene-up`, `--scene-lift`), and after it each `[data-card]` comes in its turn
 * (`--scene-rise`). With reduced motion or a very low screen nothing is set and all is in place.
 */
export function useScene<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    const head = node?.querySelector<HTMLElement>('[data-head]');
    const stage = head?.parentElement;
    if (!node || !head || !stage) return;
    if (matchMedia('(prefers-reduced-motion: reduce), (max-height: 559px)').matches) return;
    const cards = [...node.querySelectorAll<HTMLElement>('[data-card]')];
    const { title, card } = guide.doors;
    const set = (el: HTMLElement, name: string, v: number) => el.style.setProperty(name, v.toFixed(3));
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const p = scrolled(box.top, box.height, innerHeight);
      set(head, '--scene-in', step((innerHeight - box.top) / innerHeight, title.appear, title.appearFor));
      set(head, '--scene-up', step(p, title.leave, title.leaveFor));
      head.style.setProperty('--scene-lift', `${stage.clientHeight / 2 - head.offsetTop - head.offsetHeight / 2}px`);
      cards.forEach((el, i) => set(el, '--scene-rise', step(p, card.from + i * card.every, card.takes)));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(update);
    };
    node.classList.add('is-live');
    update();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(frame);
      node.classList.remove('is-live');
      removeEventListener('scroll', ask);
      removeEventListener('resize', ask);
    };
  }, []);
  return ref;
}
