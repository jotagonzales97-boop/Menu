import { assets } from '@/config/assets';
import { exploreText } from '@/config/strings/explore';
import { Title } from '@/shared/brand/Chrome';
import './listings.css';

/** The invitation for the businesses of the city, on a woven cloth. */
export function JoinBand() {
  const s = exploreText.join;
  return (
    <section class="hm-section hm-section--light" id="negocios">
      <div class="hm-wrap">
        <div class="ls-cloth" style={{ borderImageSource: `url(${assets.inn.weave})` }}>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <a class="hm-btn hm-btn--brand" href="/join">
            {s.button}
          </a>
        </div>
      </div>
    </section>
  );
}
