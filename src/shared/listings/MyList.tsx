import { exploreText as T } from '@/config/strings/explore';
import { Photo } from './Card';
import { Icon } from './Icon';
import { plan, stayDays } from './route';
import type { Item } from './show';

const t = T.list;

const groups = ['see', 'eat', 'trip', 'fest', 'more'] as const;
const groupOf = (i: Item): (typeof groups)[number] => (i.day ? 'fest' : i.trip ? 'trip' : i.meal ? 'eat' : i.shelves.includes('see') ? 'see' : 'more');

/** What was kept, by what it is, each with the day it is on if it has one; from here it goes to the visitor's days. */
export function MyList({ stops, saved, onDays, onOpen, onRemove }: { stops: Item[]; /** The last one kept: it is said aloud. */ saved?: string; onDays: () => void; onOpen: (item: Item) => void; onRemove: (item: Item) => void }) {
  const week = stayDays();
  const dayOf = (name: string) => week.indexOf(plan.value?.find((p) => p.name === name)?.day ?? '');
  return (
    <section class="ls-mine" aria-label={t.name}>
      <h2>
        {t.name}
        <span key={stops.length}>{stops.length}</span>
      </h2>
      <div class="ls-mine__pile" data-list>
        {stops.length ? (
          groups.map((g) => {
            const here = stops.filter((s) => groupOf(s) === g);
            return (
              here.length > 0 && (
                <div key={g}>
                  <h3>{t.groups[g]}</h3>
                  <ul>
                    {here.map((s) => (
                      <li key={s.id}>
                        <button type="button" onClick={() => onOpen(s)}>
                          <Photo item={s} />
                          <b>
                            {s.name}
                            <small>{dayOf(s.name) >= 0 ? t.planned(dayOf(s.name) + 1) : s.kind}</small>
                          </b>
                        </button>
                        <button type="button" aria-label={t.remove(s.name)} onClick={() => onRemove(s)}>
                          <Icon id="skip" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            );
          })
        ) : (
          <i />
        )}
      </div>
      <p role="status">{!stops.length ? t.empty : saved ? t.saved(saved) : t.count(stops.length)}</p>
      <div class="ls-mine__go">
        <button type="button" class="ls-go ls-go--main" disabled={!stops.length} onClick={onDays}>
          <Icon id="week" /> {t.week}
        </button>
      </div>
    </section>
  );
}
