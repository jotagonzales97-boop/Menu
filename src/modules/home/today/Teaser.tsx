import { useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import { Title } from '@/shared/brand/Chrome';
import { Deck } from '@/shared/listings/Deck';
import { passed, route, traveller } from '@/shared/listings/route';
import { rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { enterApp, openApp } from '../app/state';

/** The home page's taste of the app: the pile of cards, and the two ways in. */
export function Teaser({ dir }: { dir: ReturnType<typeof useDirectory> }) {
  const { now, open, go, keep } = dir;
  const [steps, setSteps] = useState<readonly { item: Item; kept: boolean }[]>([]);
  const [back, setBack] = useState<-1 | 0 | 1>(0);
  const left = rankingOf('see').filter((i) => !route.value.includes(i.name) && !passed.value.includes(i.name));
  const last = steps[steps.length - 1];

  const decide = (item: Item, kept: boolean) => {
    setBack(0);
    setSteps((v) => [...v, { item, kept }]);
    if (kept) {
      keep(item);
      // once the card has flown to its place, into the app
      setTimeout(() => enterApp(!!traveller.value?.name), 450);
    } else passed.value = [...passed.value, item.name];
  };
  const undo = () => {
    if (!last) return;
    setSteps((v) => v.slice(0, -1));
    setBack(last.kept ? 1 : -1);
    if (!last.kept) passed.value = passed.value.filter((n) => n !== last.item.name);
    else if (route.value.includes(last.item.name)) keep(last.item);
  };

  return (
    <section class="hm-section hm-section--dark hm-now" id="ahora">
      <span id="comer" />
      <div class="hm-now__glow" aria-hidden="true">
        {left[0]?.tall && <img key={left[0].id} src={left[0].tall} alt="" />}
      </div>
      <div class="hm-wrap ap-teaser">
        <div class="ap-teaser__words">
          <p class="hm-kicker">{T.home.kicker}</p>
          <h2 class="hm-title">
            <Title a={T.home.title} b={T.home.accent} />
          </h2>
          <p>{T.app.sample}</p>
          <div class="hm-actions">
            <button type="button" class="hm-btn hm-btn--brand" onClick={() => openApp('descubrir')}>
              {T.app.open}
            </button>
            <button type="button" class="hm-btn hm-btn--ghost" data-list onClick={() => openApp('viaje')}>
              {T.app.build}
              {route.value.length > 0 && ` (${route.value.length})`}
            </button>
          </div>
        </div>
        <div class="hm-now__deck ap-teaser__deck">
          <Deck items={left} today={now.today} moment={now.asleep ? undefined : now.moment} back={back} canUndo={steps.length > 0} onDecide={decide} onUndo={undo} onOpen={open} onGo={go}>
            <div class="hm-now__end notch">
              <p>{T.deck.doneText}</p>
              <button type="button" class="hm-btn hm-btn--brand" onClick={() => openApp('descubrir')}>
                {T.app.open}
              </button>
            </div>
          </Deck>
        </div>
      </div>
    </section>
  );
}
