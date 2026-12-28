import { useEffect, useRef } from 'preact/hooks';

/**
 * Marks with `is-seen` each `[data-seen]` inside the node as it comes on screen. `again`: the mark goes away when
 * it leaves. The node gets `is-watching`, so without this (or with reduced motion) nothing waits hidden.
 */
export function useSeen<T extends HTMLElement>({ share = 0.35, again = false, key }: { share?: number; again?: boolean; key?: unknown } = {}) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting || again) target.classList.toggle('is-seen', isIntersecting);
          if (isIntersecting && !again) watch.unobserve(target);
        }
      },
      { threshold: share },
    );
    node.classList.add('is-watching');
    node.querySelectorAll('[data-seen]').forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [key]);
  return ref;
}
