import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { Reel } from './Reel';

/** The invitation, two buttons and an arcade of the city: the photos pass in the middle arch and the mascot runs round it. */
export function Hero({ entered }: { entered: boolean }) {
  const h = T.hero;
  const [left, right] = home.sides.map((i) => (
    <div class="hm-arcade__side" key={i}>
      <img src={assets.sucre[i]} alt="" />
    </div>
  ));
  return (
    <section class="hm-hero">
      <div class="hm-wrap hm-hero__words">
        <p class="hm-kicker">{h.kicker}</p>
        <h1 class="hm-hero__title">
          {h.title} <em>{h.accent}</em>
        </h1>
        <p class="hm-hero__lead">{h.lead}</p>
        <div class="hm-actions">
          <a class="hm-btn hm-btn--brand" href="#dia">
            {h.primary}
          </a>
          <a class="hm-btn hm-btn--ghost" href="#escuela">
            {h.secondary}
          </a>
        </div>
      </div>
      <div class="hm-arcade" aria-hidden="true">
        {left}
        <div class="hm-stage">{entered && <Reel />}</div>
        {right}
      </div>
    </section>
  );
}
