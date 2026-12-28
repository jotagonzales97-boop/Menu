import { useEffect, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { exploreText as T } from '@/config/strings/explore';
import { CATEGORIES, type Category } from '@/core/listings/types';
import { Title } from '@/shared/brand/Chrome';
import { Icon } from './Icon';
import './listings.css';
import './deck.css';

const s = T.join;
/** The picture that stands for each kind of business. */
const pictures: Record<Category, string> = {
  see: assets.listings.neri!,
  eat: assets.listings.natty!,
  do: assets.listings.joyride!,
  shop: assets.listings.parati!,
  sleep: assets.site.room,
  learn: assets.listings.school!,
};
const icons = ['heart', 'pin', 'week'] as const;

/**
 * The invitation for the businesses of the city, to be looked at: their card as a traveller would see it, one kind after
 * another, with what the traveller does with it. Registering comes after.
 */
export function JoinBand() {
  const [at, setAt] = useState(0);
  const category = CATEGORIES[at % CATEGORIES.length]!;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const turn = setInterval(() => setAt((n) => n + 1), 2600);
    return () => clearInterval(turn);
  }, []);
  return (
    <section class="hm-section ls-join" id="negocios">
      <div class="hm-wrap ls-join__in">
        <div class="ls-join__words">
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
        </div>

        <div class="ls-join__show" aria-hidden="true">
          <div class="ls-join__pile">
            <i class="notch" />
            <i class="notch" />
            <div class="dk-front notch">
              <img key={category} src={pictures[category]} alt="" loading="lazy" />
              <div class="dk-words">
                <span class="dk-kind">{T.kinds[category]}</span>
                <h3>{s.sample}</h3>
                <p>{s.line}</p>
              </div>
            </div>
          </div>
          {s.bubbles.map((words, i) => (
            <span key={words} class="ls-join__bubble notch">
              <Icon id={icons[i]!} /> {words}
            </span>
          ))}
        </div>

        <ol class="ls-join__steps">
          {s.steps.map(([title, text], i) => (
            <li key={title}>
              <b>{i + 1}</b>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div class="ls-join__go">
          <a class="ls-go ls-go--dark" href="/join">
            {s.button}
          </a>
          <span>{s.free}</span>
          <a class="ls-join__mine" href="/business">
            {s.mine}
          </a>
        </div>
      </div>
    </section>
  );
}
