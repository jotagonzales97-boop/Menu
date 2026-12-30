import { useEffect, useMemo, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { explore } from '@/config/explore';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { ANYTHING, asks, deal, onShelf, pile, SHELVES, type Shelf, type Wish } from '@/core/listings/shelf';
import { addDays } from '@/core/lodging/quote';
import { Title } from '@/shared/brand/Chrome';
import { Photo, Sheet } from '@/shared/listings/Card';
import { Deck } from '@/shared/listings/Deck';
import { Filters, Groups, Search } from '@/shared/listings/Filters';
import { Icon } from '@/shared/listings/Icon';
import { MyList } from '@/shared/listings/MyList';
import { passed, route } from '@/shared/listings/route';
import { rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import type { Over } from './Today';

const t = T.home;

/** The groups in sight; the rest is found by searching. */
const bar: readonly Shelf[] = ['see', 'eat', 'trip', 'fest'];

/** The pages inside the app have a door of their own, beside the groups. */
const doors = home.extras.map((id) => ({ id, photo: assets.doors[id], mark: assets.doorMarks[id] }));

/**
 * What there is to do, one group at a time: to see and to eat in the order of the ranking, the rest as they come.
 * Each card is thrown to a side, yes or no; the yes go to the visitor's list, and from there to their days. Who pays
 * gets a card every so many, labelled: the order of the ranking is not sold.
 */
export function Picks({ dir, stops, onOver, onDays }: { dir: ReturnType<typeof useDirectory>; stops: Item[]; onOver: (over: Over) => void; onDays: () => void }) {
  const { now, items, open, go, keep } = dir;
  const [wish, setWish] = useState<Wish>(() => ({ ...ANYTHING, shelf: location.hash === '#comer' ? 'eat' : 'see' }));
  const [finding, setFinding] = useState(false);
  const [listing, setListing] = useState(false);
  const [steps, setSteps] = useState<readonly { item: Item; kept: boolean }[]>([]);
  const [back, setBack] = useState<-1 | 0 | 1>(0);
  const group = wish.shelf;
  const asked = asks(wish);
  const byRank = (group === 'see' || group === 'eat') && !asked;

  // asked for from a page that is open over this one
  useEffect(() => {
    const on = () => {
      if (location.hash === '#comer') toGroup('eat');
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  /** What had an answer on coming in goes last: the first ones are always new. */
  const [old] = useState(() => new Set([...route.value, ...passed.value]));
  const found = useMemo(() => {
    const late = (list: readonly Item[]) => [...list].sort((a, b) => Number(old.has(a.name)) - Number(old.has(b.name)));
    // who writes looks among everything: the groups are out of sight meanwhile
    if (!byRank) return late(pile(items, wish.query ? { ...wish, shelf: 'all' } : wish, now.today, addDays(now.today, explore.soon), explore.every));
    const ranked = rankingOf(group as 'see' | 'eat');
    const also = items.filter((i) => i.plan === 'free' && i.shelves.includes(group as Shelf) && !ranked.some((r) => r.name === i.name));
    return [...late(ranked), ...late(also)];
  }, [items, wish, now.today]);
  const guests = byRank ? items.filter((i) => i.plan !== 'free' && (group === 'eat') === i.meal) : [];
  const answered = (name: string) => route.value.includes(name) || passed.value.includes(name);
  const left = deal(found, guests, explore.round + 1).filter((i) => !answered(i.name));
  const top = left[0];
  const last = steps[steps.length - 1];
  const shelves = useMemo(() => SHELVES.filter((s) => items.some((i) => i.shelves.includes(s))), [items]);

  const change = (part: Partial<Wish>) => {
    setBack(0);
    setWish((w) => ({ ...w, ...part }));
  };
  const toGroup = (shelf: Shelf | 'all') => {
    setBack(0);
    setSteps([]);
    setWish((w) => onShelf(w, shelf));
  };
  const decide = (item: Item, kept: boolean) => {
    setBack(0);
    setSteps((v) => [...v, { item, kept }]);
    if (kept) keep(item);
    else passed.value = [...passed.value, item.name];
  };
  const undo = () => {
    if (!last) return;
    setSteps((v) => v.slice(0, -1));
    setBack(last.kept ? 1 : -1);
    if (!last.kept) passed.value = passed.value.filter((n) => n !== last.item.name);
    else if (route.value.includes(last.item.name)) keep(last.item);
  };
  const again = () => {
    setBack(0);
    setSteps([]);
    passed.value = [];
  };
  /** The next thing to look at when a group has been answered. */
  const next: 'see' | 'eat' = group === 'see' ? 'eat' : 'see';
  const search = <Search value={wish.query} onInput={(query) => change({ query })} />;

  return (
    <section class="hm-section hm-section--dark hm-now ap-discover">
      {/* the picture of the card, blurred, lights the whole section */}
      <div class="hm-now__glow" aria-hidden="true">
        {top?.tall && <img key={top.id} src={top.tall} alt="" />}
      </div>
      <div class="ap-discover__in">
        <div class="ap-tools">
          <button type="button" class="ap-find notch" aria-haspopup="dialog" onClick={() => setFinding(true)}>
            <Icon id="search" /> <span>{t.find}</span>
            {asked > 0 && <b>{asked}</b>}
          </button>
          <button type="button" class="ap-help notch" aria-haspopup="dialog" aria-label={T.helper.open} title={T.helper.open} onClick={() => onOver('helper')}>
            {T.helper.short}
          </button>
          <button type="button" class="ap-like notch" data-list aria-haspopup="dialog" aria-label={`${T.list.name}: ${stops.length}`} onClick={() => setListing(true)}>
            <Icon id="heart" />
            {stops.length > 0 && <b key={stops.length}>{stops.length}</b>}
          </button>
        </div>

        <div class="ap-bar">
          <Groups shelves={bar} value={group} onPick={toGroup} all={false} />
          <div class="ap-doors">
            {doors.map((d) => (
              <button key={d.id} type="button" class="ap-door notch" aria-haspopup="dialog" onClick={() => onOver(d.id)}>
                <img class="ap-door__photo" src={d.photo} alt="" loading="lazy" />
                <img class="ap-door__mark" src={d.mark} alt="" loading="lazy" />
                <span>
                  <strong>{t.extras[d.id][0]}</strong>
                  <small>{t.extras[d.id][1]}</small>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div class="hm-now__deck">
          <Deck key={group} items={left} today={now.today} moment={now.asleep ? undefined : now.moment} back={back} canUndo={steps.length > 0} onDecide={decide} onUndo={undo} onOpen={open} onGo={go}>
            <div class="hm-now__end notch">
              {found.length ? (
                <>
                  <h3>
                    <Title a={T.deck.done} b={T.deck.doneAccent} />
                  </h3>
                  <p>{T.deck.doneText}</p>
                  <button type="button" class="hm-btn hm-btn--brand" onClick={() => toGroup(next)}>
                    {t.other[next]}
                  </button>
                  <button type="button" class="hm-btn hm-btn--ghost" onClick={again}>
                    {T.deck.again}
                  </button>
                </>
              ) : (
                <>
                  <p>{T.none}</p>
                  <button type="button" class="hm-btn hm-btn--ghost" onClick={() => change({ ...ANYTHING, shelf: group })}>
                    {T.clear}
                  </button>
                </>
              )}
            </div>
          </Deck>
        </div>

      </div>

      {listing && (
        <Sheet label={T.list.name} onClose={() => setListing(false)} cls="ap-mine">
          <MyList stops={stops} saved={last?.kept ? last.item.name : undefined} onDays={onDays} onOpen={open} onRemove={keep} />
        </Sheet>
      )}

      {finding && (
        <Sheet label={t.find} onClose={() => setFinding(false)} cls="fl-find">
          <div class="sr-top">
            {search}
            <div class={`sr-chips${wish.query ? ' is-away' : ''}`} role="group" aria-label={T.filter}>
              {(['all', ...shelves] as const).map((s) => (
                <button key={s} type="button" aria-pressed={s === group} onClick={() => toGroup(s)}>
                  {T.shelves[s]}
                </button>
              ))}
            </div>
          </div>
          <details class="sr-more">
            <summary>
              {t.filters}
              {asked > 0 && <b>{asked}</b>}
            </summary>
            <Filters wish={wish} onWish={change} />
          </details>
          <p class="ap-count" role="status">
            {found.length ? T.results(found.length) : T.none}
          </p>
          <ul class="sr-list">
            {found.map((i) => {
              const kept = route.value.includes(i.name);
              return (
                <li key={i.id}>
                  <button type="button" class="sr-what" onClick={() => open(i)}>
                    <Photo item={i} />
                    <span>
                      <small>{i.kind}</small>
                      <b>{i.name}</b>
                      {i.from > 0 && <small>{T.deck.from(i.from)}</small>}
                    </span>
                  </button>
                  <button type="button" class="sr-like" aria-pressed={kept} aria-label={`${T.helper.add}: ${i.name}`} onClick={() => keep(i)}>
                    <Icon id="heart" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
    </section>
  );
}
