import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Title, usePageTitle } from '@/shared/brand/Chrome';
import { Plates } from './Plates';

/** The letter: an old sheet on the colonial table, with the way out and nothing else. */
export function Carta() {
  const s = T.letter;
  usePageTitle(T.titles.carta);
  return (
    <main class="hm gd gd-desk" style={{ backgroundImage: `url(${assets.deskTable})` }}>
      <a class="hm-btn hm-btn--black" href="/#guia">
        {T.food.exit}
      </a>
      <div class="gd-letter__sheet" style={{ backgroundImage: `url(${assets.oldPaper})` }}>
        <div class="gd-letter__scroll">
          <p class="hm-kicker">{s.kicker}</p>
          <h1>{s.title}</h1>
          <p class="gd-letter__text">{s.text}</p>
          <p class="gd-letter__sign">
            <strong>{s.sign}</strong>
            <small>{s.note}</small>
          </p>
        </div>
      </div>
    </main>
  );
}

/** The food: one sheet of a menu that fills the screen, with the way out above and, after the last dish, the way to the cafe's menu. */
export function Cocina() {
  const s = T.food;
  usePageTitle(T.titles.cocina);
  return (
    <main class="hm gd gd-carte" style={{ backgroundImage: `url(${assets.deskTable})` }}>
      <a class="hm-btn hm-btn--black gd-carte__out" href="/#guia">
        {s.exit}
      </a>
      <div class="gd-carte__sheet" style={{ backgroundImage: `url(${assets.menuSheet})` }}>
        {/* what does not fit scrolls inside the sheet; its woven frame stays */}
        <div class="gd-carte__scroll">
          <p class="hm-kicker">{s.kicker}</p>
          <h1 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h1>
          <p class="gd-carte__intro">{s.text}</p>
          <Plates />
          {/* after the last dish, the cafe's own invitation */}
          <aside class="gd-carte__invite">
            <h2>{s.invite.title}</h2>
            <p>{s.invite.text}</p>
            <a class="hm-btn hm-btn--cafe" href="/menu">
              {s.invite.button}
            </a>
          </aside>
        </div>
      </div>
    </main>
  );
}
