import { CITY_UTC_OFFSET, explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { cityNow } from '@/core/events/calendar';
import { stay } from '@/core/listings/week';
import { Photo } from './Card';
import { Icon } from './Icon';
import { days, hours, notes, start } from './route';
import { sendUrl } from './send';
import type { Item } from './show';

const t = T.list;

/** The days the visitor is here: from the day picked, or from today. */
export function stayDays(): string[] {
  const { today } = cityNow(Date.now(), CITY_UTC_OFFSET);
  return stay(start.value > today ? start.value : today, explore.stay);
}

/** The whole list on its way to a chat. */
export const chatUrl = (stops: readonly Item[]): string => sendUrl({ stops, days: stayDays(), chosen: days.value, hours: hours.value, notes: notes.value });

/** A corner of the page where what is kept piles up, and from where it goes to the planner or to a chat. */
export function MyList({ stops, saved, onWeek, onOpen }: { stops: Item[]; /** The last one kept: it is said aloud. */ saved?: string; /** The planner is on this page: it opens without going anywhere. */ onWeek?: () => void; onOpen: (item: Item) => void }) {
  return (
    <section class="ls-mine" aria-label={t.name}>
      <h2>
        {t.name}
        <span key={stops.length}>{stops.length}</span>
      </h2>
      <div class="ls-mine__pile" data-list>
        {stops.length ? (
          stops.slice(-8).map((s) => (
            <button key={s.id} type="button" title={s.name} aria-label={s.name} onClick={() => onOpen(s)}>
              <Photo item={s} />
            </button>
          ))
        ) : (
          <>
            {[0, 1, 2, 3].map((n) => (
              <i key={n} />
            ))}
          </>
        )}
      </div>
      <p role="status">{!stops.length ? t.empty : saved ? t.saved(saved) : t.count(stops.length)}</p>
      <div class="ls-mine__go">
        <a
          class={`ls-go ls-go--main${stops.length ? '' : ' is-off'}`}
          href="/explore/week"
          onClick={(e) => {
            if (!onWeek) return;
            e.preventDefault();
            onWeek();
          }}
        >
          <Icon id="week" /> {t.week}
        </a>
        {stops.length > 0 && (
          <a class="ls-go" href={chatUrl(stops)} target="_blank" rel="noopener">
            <Icon id="send" /> {t.send}
          </a>
        )}
      </div>
    </section>
  );
}
