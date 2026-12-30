import { assets } from '@/config/assets';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { HOURS } from '@/core/listings/route';
import { BUDGETS, type Shelf, type Wish } from '@/core/listings/shelf';
import { Choice } from './Fields';
import { Icon } from './Icon';
import './filters.css';

type Group = Shelf | 'all';

/** The picture of each group. */
const pictures: Record<Group, string> = {
  all: assets.listings.plaza!,
  see: assets.listings.recoleta!,
  eat: assets.listings.natty!,
  trip: assets.listings.maragua!,
  fest: assets.listings.pujllay!,
  more: assets.listings.school!,
};

/** The groups, each with its picture: the first thing to choose. */
export function Groups({ shelves, value, onPick, all = true }: { shelves: readonly Shelf[]; value: Group; onPick: (shelf: Group) => void; /** With the mix of everything first. */ all?: boolean }) {
  return (
    <div class="fl-groups" role="group" aria-label={T.filter}>
      {[...(all ? (['all'] as const) : []), ...shelves].map((s) => (
        <button key={s} type="button" class={s === value ? 'is-on' : ''} aria-pressed={s === value} onClick={() => onPick(s)}>
          <span>
            <img src={pictures[s]} alt="" />
          </span>
          {T.shelves[s]}
        </button>
      ))}
    </div>
  );
}

export const Search = ({ value, onInput }: { value: string; onInput: (query: string) => void }) => (
  <label class="fl-search notch" style={{ '--scene-typed': value.length }}>
    <Icon id="search" />
    <input type="search" aria-label={T.search} placeholder={T.search} value={value} onInput={(e) => onInput(e.currentTarget.value)} />
  </label>
);

const hours = (['any', ...HOURS] as const).map((h) => [h, T.when[h]] as const);
const tastes = ['any', ...explore.tastes].map((t) => [t, T.taste[t]!] as const);
const budgets = BUDGETS.map((b) => [b, T.budget[b]] as const);

/** What can be asked of the group: food is chosen by what one feels like and what it costs, places by how one goes. */
export function Filters({ wish, onWish }: { wish: Wish; onWish: (part: Partial<Wish>) => void }) {
  const food = wish.shelf === 'eat';
  const ways = wish.shelf === 'all' || wish.shelf === 'see' ? (['near', 'free', 'family'] as const) : [];
  return (
    <div class="fl-filters">
      {food && (
        <div>
          <h3>{T.taste.label}</h3>
          <Choice label={T.taste.label!} options={tastes} value={wish.taste} onPick={(taste) => onWish({ taste })} />
        </div>
      )}
      {food && (
        <div>
          <h3>{T.budget.label}</h3>
          <Choice label={T.budget.label} options={budgets} value={wish.budget} onPick={(budget) => onWish({ budget })} />
        </div>
      )}
      {ways.length > 0 && (
        <div>
          <h3>{T.with}</h3>
          <div class="ls-choice" role="group" aria-label={T.with}>
            {ways.map((k) => (
              <button key={k} type="button" aria-pressed={wish[k]} class={wish[k] ? 'is-on' : ''} onClick={() => onWish({ [k]: !wish[k] })}>
                {T[k]}
              </button>
            ))}
          </div>
        </div>
      )}
      {!food && wish.shelf !== 'fest' && (
        <div>
          <h3>{T.when.label}</h3>
          <Choice label={T.when.label} options={hours} value={wish.when} onPick={(when) => onWish({ when })} />
        </div>
      )}
    </div>
  );
}
