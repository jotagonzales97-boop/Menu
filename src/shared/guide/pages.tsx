import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { Title, usePageTitle } from '@/shared/brand/Chrome';
import { Icon } from '@/shared/listings/Icon';
import { route } from '@/shared/listings/route';
import '@/shared/listings/listings.css';
import './guide.css';
import { Plates } from './Plates';

/** Inside the app these pages are windows: their buttons close them or act there. By their own address, they are links. */
export interface Inside {
  onExit?: () => void;
  onWeek?: () => void;
  onPlaces?: () => void;
}

const Way = ({ cls, href, go, list, children }: { cls: string; href: string; go?: () => void; list?: boolean; children: ComponentChildren }) =>
  go ? (
    <button type="button" class={cls} data-list={list || undefined} onClick={go}>
      {children}
    </button>
  ) : (
    <a class={cls} href={href} data-list={list || undefined}>
      {children}
    </a>
  );

/** The letter: an old sheet on the colonial table, with the way out and nothing else. */
export function Carta() {
  const s = T.letter;
  usePageTitle(T.titles.carta);
  return (
    <main class="hm gd gd-desk" style={{ backgroundImage: `url(${assets.deskTable})` }}>
      <a class="hm-btn hm-btn--black" href="/#ahora">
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
export function Cocina({ onExit, onWeek, onPlaces }: Inside) {
  const s = T.food;
  usePageTitle(T.titles.cocina);
  return (
    <div class="hm gd gd-carte" style={{ backgroundImage: `url(${assets.deskTable})` }}>
      <div class="gd-carte__bar">
        <Way cls="ls-go ls-go--dark" href="/#ahora" go={onExit}>
          {s.exit}
        </Way>
        <Way cls="ls-go ls-go--main" href="/#plan" go={onWeek} list>
          <Icon id="week" /> {s.week} ({route.value.length})
        </Way>
      </div>
      <div class="gd-carte__sheet" style={{ borderImageSource: `url(${assets.menuSheet})` }}>
        {/* what does not fit scrolls inside the sheet; its woven frame stays */}
        <div class="gd-carte__scroll">
          <p class="hm-kicker">{s.kicker}</p>
          <h1 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h1>
          <p class="gd-carte__intro">{s.text}</p>
          <p class="gd-carte__how">
            <Icon id="turn" /> {s.how}
          </p>
          <Plates />
          <Way cls="ls-go ls-go--main gd-carte__all" href="/#comer" go={onPlaces}>
            {s.places}
          </Way>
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
    </div>
  );
}
