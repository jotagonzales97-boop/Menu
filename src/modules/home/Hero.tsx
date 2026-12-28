import { useLayoutEffect, useRef } from 'preact/hooks';
import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { Portal } from '@/shared/brand/Portal';
import { Reel } from './Reel';

/** The invitation, two buttons and three portals of the city: the photos pass in the middle one and the mascot runs round them. */
export function Hero({ entered }: { entered: boolean }) {
  const h = T.hero;
  const strip = useRef<HTMLDivElement>(null);
  // on a phone the portals are a strip to slide: it opens on the middle one
  useLayoutEffect(() => {
    const el = strip.current!;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  const { left, middle, right } = home.portals;
  const [first, last] = home.sides.map((i) => <img key={i} src={assets.sucre[i]} alt="" />);
  return (
    <section class="hm-hero">
      <div class="hm-wrap hm-hero__words">
        <p class="hm-kicker">{h.kicker}</p>
        <h1 class="hm-hero__title">
          {h.title} <em>{h.accent}</em>
        </h1>
        <p class="hm-hero__lead">{h.lead}</p>
        <div class="hm-actions">
          <a class="hm-btn hm-btn--brand" href="#plan">
            {h.primary}
          </a>
          <a class="hm-btn hm-btn--ghost" href="/school">
            {h.secondary}
          </a>
        </div>
      </div>
      <div class="hm-arcade" ref={strip} aria-hidden="true" tabIndex={-1}>
        <Portal {...left}>{first}</Portal>
        <Portal {...middle} class="hm-stage">
          {entered && <Reel />}
        </Portal>
        <Portal {...right}>{last}</Portal>
      </div>
    </section>
  );
}
