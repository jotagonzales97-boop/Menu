import { assets } from '@/config/assets';
import { housesText } from '@/config/strings/houses';
import { site as T } from '@/config/strings/site';
import { Title } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { Quote } from '@/shared/brand/Quote';
import { Sleeper } from './Sleeper';

/** The day ends here: the house, at night, with the mascot asleep in her bed. */
export function Inn() {
  const s = T.inn;
  return (
    <section class="hm-section hm-section--dark hm-night" id="hospedaje">
      <div class="hm-inn__sky" aria-hidden="true">
        <i />
        <i />
      </div>
      <div class="hm-wrap hm-inn">
        {/* no frame: the light of the room goes on past its edges until the night takes it */}
        <div class="hm-inn__room">
          <img class="hm-inn__halo" src={assets.site.room} alt="" loading="lazy" />
          <div class="hm-inn__scene">
            <img class="hm-inn__photo" src={assets.site.room} alt={s.photo} loading="lazy" />
            <Sleeper />
          </div>
        </div>
        <div class="hm-house__words">
          <p class="hm-inn__hush">{s.hush}</p>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <ul class="hm-points">
            {s.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div class="hm-actions">
            <a class="hm-btn hm-btn--brand" href="/lodging">
              {s.primary}
            </a>
          </div>
          <Quote {...s.quote} />
        </div>
      </div>
    </section>
  );
}

/** The other two houses of the brand, each with its own colours: here only the way in, the rest is on their pages. */
export function Houses() {
  const s = housesText.home;
  return (
    <section class="hm-houses" id="casa">
      <header class="hm-wrap hm-center">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title">
          <Title a={s.title} b={s.accent} />
        </h2>
      </header>
      <div class="hm-houses__two">
        <a class="hm-house hm-house--school" href="/school">
          <span class="hm-house__window">
            <Portal stone="clasico" lazy>
              <img src={assets.guide.window} alt={s.school.photo} loading="lazy" />
            </Portal>
          </span>
          <h3>{s.school.name}</h3>
          <p>{s.school.line}</p>
          <span class="hm-btn hm-btn--brand">{s.school.link}</span>
        </a>
        <a class="hm-house hm-house--cafe" href="/cafe">
          <span class="hm-house__cups">
            {(['matcha', 'latte', 'moquita'] as const).map((k) => (
              <img key={k} src={assets.shelf[k]} alt="" loading="lazy" />
            ))}
          </span>
          <h3>{s.cafe.name}</h3>
          <p>{s.cafe.line}</p>
          <span class="hm-btn hm-btn--cafe">{s.cafe.link}</span>
        </a>
      </div>
    </section>
  );
}
