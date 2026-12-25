import { useState } from 'preact/hooks';
import { services } from '@/app/services';
import { explore, type MomentId } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { find } from '@/core/listings/rank';
import { routeUrl } from '@/core/listings/route';
import { CATEGORIES, type Category } from '@/core/listings/types';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Dates, Photo, Sheet } from '@/shared/listings/Card';
import { Choice } from '@/shared/listings/Fields';
import { JoinBand } from '@/shared/listings/JoinBand';
import { route, setRoute, toggleStop } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import { useDirectory } from '@/shared/listings/useDirectory';
import { Carousel } from './Carousel';
import './explore.css';

type When = MomentId | 'any';
const categories = [['all', T.categories.all], ...CATEGORIES.map((c) => [c, T.categories[c]] as const)] as const;
const moments: readonly (readonly [When, string])[] = [['any', T.when.any], ['morning', T.when.morning], ['noon', T.when.noon], ['afternoon', T.when.afternoon], ['night', T.when.night]];

/** What to do in the city: places, businesses and dates in one search, and a route to take along. */
export function ExploreModule() {
  usePageTitle(T.page);
  const { now, items, dates, open, sheet } = useDirectory(services.directory);
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [when, setWhen] = useState<When>('any');
  const [query, setQuery] = useState('');
  const [packing, setPacking] = useState(false);

  const found = find(items, category, query).filter((i) => when === 'any' || !i.moments.length || i.moments.includes(when));
  const clear = () => {
    setCategory('all');
    setWhen('any');
    setQuery('');
  };
  const stops = route.value.map((name) => items.find((i) => i.name === name)).filter((i): i is Item => !!i);

  return (
    <div class="hm ex">
      <Header current="/explore" />
      <main>
        <section class="ex-hero">
          <div class="hm-wrap">
            <p class="ex-clock">
              {T.hero.clock} <time>{now.time}</time>
            </p>
            <h1>
              <Title a={T.hero.title} b={T.hero.accent} />
            </h1>
            <p>{T.hero.moments[now.moment]}</p>
          </div>
        </section>

        <section class="ex-find" aria-label={T.filter}>
          <div class="hm-wrap">
            <input type="search" aria-label={T.search} placeholder={T.search} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
            <Choice label={T.filter} options={categories} value={category} onPick={setCategory} />
            <Choice label={T.when.label} options={moments} value={when} onPick={setWhen} />
          </div>
        </section>

        <section class="ex-results">
          <p class="hm-wrap ex-count" role="status">
            {T.results(found.length)}
          </p>
          {found.length ? (
            // a new set of places starts again from its first one
            <Carousel key={found.map((i) => i.id).join()} items={found} onOpen={open} />
          ) : (
            <div class="ex-none">
              <p>{T.none}</p>
              <button type="button" class="hm-btn hm-btn--ghost" onClick={clear}>
                {T.clear}
              </button>
            </div>
          )}
        </section>

        <section class="hm-section hm-section--dark ex-agenda" id="fechas">
          <div class="hm-wrap">
            <p class="hm-kicker">{T.agenda.kicker}</p>
            <h2 class="hm-title">
              <Title a={T.agenda.title} b={T.agenda.accent} />
            </h2>
            <p class="hm-text">{T.agenda.text}</p>
            <Dates rows={dates} today={now.today} onOpen={open} />
          </div>
        </section>

        <JoinBand />
      </main>
      <Footer />
      {stops.length > 0 && (
        <button type="button" class="ex-route" onClick={() => setPacking(true)}>
          <strong>{T.route.title}</strong> {T.route.count(stops.length)}
        </button>
      )}
      {sheet}
      {packing && <RouteSheet stops={stops} onClose={() => setPacking(false)} />}
    </div>
  );
}

/** The places kept, in order, on their way to the map or to a chat. */
function RouteSheet({ stops, onClose }: { stops: Item[]; onClose: () => void }) {
  const r = T.route;
  const map = routeUrl(explore.route, stops.map((s) => s.query || s.name), explore.maxStops);
  const message = [r.message, ...stops.map((s, i) => `${i + 1}. ${s.name}`), map].join('\n');
  const lift = (i: number) => {
    const names = stops.map((s) => s.name);
    names.splice(i - 1, 2, names[i]!, names[i - 1]!);
    setRoute([...names, ...route.value.filter((n) => !names.includes(n))]);
  };
  return (
    <Sheet label={r.title} onClose={onClose} cls="ex-pack">
      <div class="ls-detail">
        <h2>{r.title}</h2>
        {stops.length ? (
          <>
            <ol>
              {stops.map((s, i) => (
                <li key={s.id}>
                  <Photo item={s} />
                  <strong>{s.name}</strong>
                  {i > 0 && (
                    <button type="button" onClick={() => lift(i)}>
                      {r.up}
                    </button>
                  )}
                  <button type="button" onClick={() => toggleStop(s.name)}>
                    {r.remove}
                  </button>
                </li>
              ))}
            </ol>
            <div class="hm-actions">
              <a class="hm-btn hm-btn--brand" href={map} target="_blank" rel="noopener">
                {r.map}
              </a>
              <a class="hm-btn hm-btn--ghost" href={`${explore.chat}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">
                {r.send}
              </a>
            </div>
          </>
        ) : (
          <p>{r.empty}</p>
        )}
      </div>
    </Sheet>
  );
}
