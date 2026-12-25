import { exploreText as T } from '@/config/strings/explore';
import { HOURS } from '@/core/listings/route';
import type { Shelf, Wish } from '@/core/listings/shelf';
import { Choice } from '@/shared/listings/Fields';

export type View = 'cards' | 'list';

interface Props {
  wish: Wish;
  /** Those with something in them. */
  shelves: readonly Shelf[];
  view: View;
  onWish: (part: Partial<Wish>) => void;
  onView: (view: View) => void;
}

export const shelfOptions = (shelves: readonly Shelf[]) => (['all', ...shelves] as const).map((s) => [s, T.shelves[s]] as const);
const hours = (['any', ...HOURS] as const).map((h) => [h, T.when[h]] as const);
const views = (['cards', 'list'] as const).map((v) => [v, T.view[v]] as const);

/** Everything that can be asked for, in one place: beside the cards on a wide screen, in a window on a phone. */
export function Filters({ wish, shelves, view, onWish, onView }: Props) {
  return (
    <div class="ex-filters">
      <input type="search" aria-label={T.search} placeholder={T.search} value={wish.query} onInput={(e) => onWish({ query: e.currentTarget.value })} />
      <div>
        <h3>{T.filter}</h3>
        <Choice label={T.filter} options={shelfOptions(shelves)} value={wish.shelf} onPick={(shelf) => onWish({ shelf })} />
      </div>
      <div>
        <h3>{T.when.label}</h3>
        <Choice label={T.when.label} options={hours} value={wish.when} onPick={(when) => onWish({ when })} />
      </div>
      <div>
        <h3>{T.with}</h3>
        <div class="ls-choice" role="group" aria-label={T.with}>
          {(['free', 'family'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={wish[k]} class={wish[k] ? 'is-on' : ''} onClick={() => onWish({ [k]: !wish[k] })}>
              {T[k]}
            </button>
          ))}
        </div>
      </div>
      <div class="ex-filters__view">
        <h3>{T.view.label}</h3>
        <Choice label={T.view.label} options={views} value={view} onPick={onView} />
      </div>
    </div>
  );
}
