import { assets } from '@/config/assets';
import { exploreText as T } from '@/config/strings/explore';
import { LIMITS } from '@/core/listings/parse';
import { CATEGORIES, type Category } from '@/core/listings/types';
import { Title } from '@/shared/brand/Chrome';
import { draft } from './draft';
import { Choice } from './Fields';
import './listings.css';
import './deck.css';

const s = T.join;
const kinds = CATEGORIES.map((c) => [c, T.categories[c]] as const);
/** The picture that stands for each kind of business. */
const pictures: Record<Category, string> = {
  see: assets.listings.neri!,
  eat: assets.listings.natty!,
  do: assets.listings.joyride!,
  shop: assets.listings.parati!,
  sleep: assets.site.room,
  learn: assets.listings.school!,
};

/** The invitation for the businesses of the city: the owner writes a name and sees it at once on a card like the others. */
export function JoinBand() {
  const { name, category } = draft.value;
  return (
    <section class="hm-section ls-join" id="negocios">
      <div class="hm-wrap ls-join__in">
        <div class="ls-join__words">
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <label class="ls-join__name">
            {s.ask}
            <input type="text" class="notch" maxLength={LIMITS.name} placeholder={s.placeholder} value={name} onInput={(e) => (draft.value = { ...draft.value, name: e.currentTarget.value })} />
          </label>
          <Choice label={s.kinds} options={kinds} value={category} onPick={(c) => (draft.value = { ...draft.value, category: c })} />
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

        <figure class="ls-join__demo">
          <figcaption>{s.demo}</figcaption>
          <div class="ls-join__pile">
            <i class="notch" />
            <i class="notch" />
            <div class="dk-front notch">
              <img key={category} src={pictures[category]} alt="" loading="lazy" />
              <div class="dk-words">
                <span class="dk-kind">{T.kinds[category]}</span>
                <h3>{name.trim() || s.sample}</h3>
                <p>{s.line}</p>
                <ul>
                  {s.chips.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </figure>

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
      </div>
    </section>
  );
}
