import { useEffect, useMemo, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { services } from '@/app/services';
import { assets } from '@/config/assets';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { ANYTHING, pile, SHELVES, type Shelf, type Wish } from '@/core/listings/shelf';
import { addDays } from '@/core/lodging/quote';
import { Bound } from '@/shared/brand/Bound';
import { Footer, Header, Mark, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Card, Sheet, Story } from '@/shared/listings/Card';
import { Choice } from '@/shared/listings/Fields';
import { JoinBand } from '@/shared/listings/JoinBand';
import { route } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import { useDirectory } from '@/shared/listings/useDirectory';
import { City } from './City';
import { Deck } from './Deck';
import { Filters, shelfOptions, type View } from './Filters';
import { Icon } from './Icon';
import { RouteSheet, RouteStrip } from './MyRoute';
import './explore.css';

/** What was passed over, for as long as the site stays open: coming back does not show it again. */
const passed = signal<readonly string[]>([]);

/** /explore/trip, /explore/fest... open the page on that category. */
const asked = (): Shelf | 'all' => SHELVES.find((s) => s === location.pathname.split('/')[2]) ?? 'all';

function useWide(): boolean {
  const [wide, setWide] = useState(() => matchMedia(explore.wide).matches);
  useEffect(() => {
    const query = matchMedia(explore.wide);
    const on = () => setWide(query.matches);
    query.addEventListener('change', on);
    return () => query.removeEventListener('change', on);
  }, []);
  return wide;
}

/** Her prints, from the card to the route, each time something is kept. */
const Prints = () => (
  <div class="ex-prints" aria-hidden="true">
    {[0, 1, 2, 3].map((n) => (
      <i key={n} style={{ '--scene-step': n }}>
        <Bound />
      </i>
    ))}
  </div>
);

/**
 * "What do we do today?": every place, trip, feast and business of the city in one pile of cards. What is thrown to the
 * right makes the visitor's route; the same can be seen as a list. On a wide screen the filters, the card and all that
 * is known about it stand side by side.
 */
export function ExploreModule() {
  usePageTitle(T.page);
  const wide = useWide();
  const { now, items, open, seen, go, keep, sheet } = useDirectory(services.directory);
  const [wish, setWish] = useState<Wish>(() => ({ ...ANYTHING, shelf: asked() }));
  const [view, setView] = useState<View>('cards');
  const [over, setOver] = useState<'filters' | 'route' | 'city' | null>(null);
  const [steps, setSteps] = useState<readonly { name: string; kept: boolean }[]>([]);
  const [back, setBack] = useState<-1 | 0 | 1>(0);
  const [saves, setSaves] = useState(0);

  const shelves = useMemo(() => SHELVES.filter((s) => items.some((i) => i.shelves.includes(s))), [items]);
  /** What was already answered on coming in goes to the bottom: the pile is dealt with what is new. */
  const [old] = useState(() => new Set([...passed.value, ...route.value]));
  const found = useMemo(() => {
    const deal = (list: Item[]) => pile(list, wish, now.today, addDays(now.today, explore.soon), explore.every);
    return [...deal(items.filter((i) => !old.has(i.name))), ...deal(items.filter((i) => old.has(i.name)))];
  }, [items, wish, now.today]);
  const left = found.filter((i) => !passed.value.includes(i.name) && !route.value.includes(i.name));
  const top = left[0];
  const stops = route.value.map((name) => items.find((i) => i.name === name)).filter((i): i is Item => !!i);
  const dealt = view === 'cards';

  // on a wide screen all about the first card is in sight: that counts as seeing it
  useEffect(() => {
    if (dealt && top) seen(top);
  }, [dealt, top?.id]);

  const change = (part: Partial<Wish>) => {
    setBack(0);
    setWish((w) => ({ ...w, ...part }));
  };
  const decide = (item: Item, yes: boolean) => {
    setBack(0);
    setSteps((v) => [...v, { name: item.name, kept: yes }]);
    if (yes) {
      keep(item);
      setSaves((n) => n + 1);
    } else passed.value = [...passed.value, item.name];
  };
  const undo = () => {
    const last = steps[steps.length - 1];
    if (!last) return;
    setSteps((v) => v.slice(0, -1));
    setBack(last.kept ? 1 : -1);
    const item = items.find((i) => i.name === last.name);
    if (!last.kept) passed.value = passed.value.filter((n) => n !== last.name);
    else if (item && route.value.includes(last.name)) keep(item);
  };
  const again = () => {
    setBack(0);
    setSteps([]);
    passed.value = [];
  };

  const filters = <Filters wish={wish} shelves={shelves} view={view} onWish={change} onView={setView} />;
  const none = (
    <>
      <p>{T.none}</p>
      <button type="button" class="hm-btn hm-btn--ghost" onClick={() => change(ANYTHING)}>
        {T.clear}
      </button>
    </>
  );
  const title = (
    <h1>
      <Title a={T.hero.title} b={T.hero.accent} />
    </h1>
  );

  return (
    <div class="hm ex">
      <Header current="/explore" />
      <main>
        <div class={`ex-stage${dealt ? '' : ' ex-stage--list'}`} style={{ backgroundImage: `url(${assets.deskTable})` }}>
          {wide ? (
            <aside class="ex-side">
              {title}
              <p class="ex-clock">
                {T.hero.clock} <time>{now.time}</time>. {now.asleep ? T.hero.asleep : T.hero.moments[now.moment]}
              </p>
              {filters}
              <button type="button" class="ex-about" onClick={() => setOver('city')}>
                <Icon id="about" /> {T.about}
              </button>
            </aside>
          ) : (
            <div class="ex-top">
              <div>
                {title}
                <button type="button" aria-label={T.about} onClick={() => setOver('city')}>
                  <Icon id="about" />
                </button>
                <button type="button" aria-label={T.filters} aria-haspopup="dialog" onClick={() => setOver('filters')}>
                  <Icon id="filters" />
                  {(wish.when !== 'any' || wish.free || wish.family || !!wish.query) && <i />}
                </button>
              </div>
              <Choice label={T.filter} options={shelfOptions(shelves)} value={wish.shelf} onPick={(shelf) => change({ shelf })} />
            </div>
          )}

          {dealt ? (
            <section class="ex-deck" aria-label={T.deck.label}>
              <Deck items={left} today={now.today} moment={now.asleep ? undefined : now.moment} back={back} canUndo={steps.length > 0} onDecide={decide} onUndo={undo} onOpen={open}>
                <div class="ex-end">
                  {found.length ? (
                    <>
                      <div class="ex-end__nap" aria-hidden="true">
                        <Mark src={assets.site.isotype} cls="ex-end__her" />
                        {[0, 1, 2].map((n) => (
                          <i key={n} style={{ '--scene-step': n }}>
                            {T.deck.snore}
                          </i>
                        ))}
                      </div>
                      <h2>
                        <Title a={T.deck.done} b={T.deck.doneAccent} />
                      </h2>
                      {stops.length > 0 && <p>{T.deck.doneText}</p>}
                      <div class="hm-actions">
                        {stops.length > 0 && (
                          <button type="button" class="hm-btn hm-btn--brand" onClick={() => setOver('route')}>
                            {T.route.open}
                          </button>
                        )}
                        {found.some((i) => passed.value.includes(i.name)) && (
                          <button type="button" class="hm-btn hm-btn--ghost" onClick={again}>
                            {T.deck.again}
                          </button>
                        )}
                        {wish.shelf === 'eat' && (
                          <a class="hm-btn hm-btn--ghost" href="/guide/cocina">
                            {T.deck.food}
                          </a>
                        )}
                      </div>
                    </>
                  ) : (
                    none
                  )}
                </div>
              </Deck>
              <p class="ex-hint">
                <span role="status">{left.length > 0 && T.deck.left(left.length)}</span> {left.length > 0 && (wide ? T.deck.keys : !steps.length && T.deck.hint)}
              </p>
            </section>
          ) : (
            <section class="ex-list" aria-label={T.view.list}>
              <p role="status">{T.results(found.length)}</p>
              {found.length ? (
                <div class="ls-grid">
                  {found.map((i) => (
                    <Card key={i.id} item={i} plain mine={route.value.includes(i.name)} onOpen={() => open(i)} />
                  ))}
                </div>
              ) : (
                <div class="ex-end">{none}</div>
              )}
            </section>
          )}

          {wide && (
            <aside class="ex-right">
              {dealt && top && (
                <section class="ex-info" key={top.id} aria-live="polite">
                  <Story item={top} today={now.today} onGo={() => go(top)} />
                </section>
              )}
              <RouteStrip stops={stops} onOpen={() => setOver('route')} />
            </aside>
          )}
          {!wide && (
            <button type="button" class="ex-heart" key={`heart-${saves}`} aria-label={`${T.route.name}: ${T.route.count(stops.length)}`} onClick={() => setOver('route')}>
              <Icon id="heart" /> {stops.length}
            </button>
          )}
          {saves > 0 && <Prints key={`prints-${saves}`} />}
        </div>
        <JoinBand />
      </main>
      <Footer />
      {over === 'filters' && (
        <Sheet label={T.filters} onClose={() => setOver(null)} cls="ex-ask">
          <h2>{T.filters}</h2>
          {filters}
          <button type="button" class="hm-btn hm-btn--brand" onClick={(e) => e.currentTarget.closest('dialog')!.close()}>
            {T.show(found.length)}
          </button>
        </Sheet>
      )}
      {over === 'city' && <City onClose={() => setOver(null)} />}
      {over === 'route' && <RouteSheet stops={stops} onRemove={keep} onOpen={open} onClose={() => setOver(null)} />}
      {sheet}
    </div>
  );
}
