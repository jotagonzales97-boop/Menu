import { useEffect, useMemo, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { explore } from '@/config/explore';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { ANYTHING, asks, deal, onShelf, pile, round, SHELVES, type Shelf, type Wish } from '@/core/listings/shelf';
import { addDays } from '@/core/lodging/quote';
import { Title } from '@/shared/brand/Chrome';
import { Card, Photo, Sheet } from '@/shared/listings/Card';
import { Deck } from '@/shared/listings/Deck';
import { Filters, Groups, Search } from '@/shared/listings/Filters';
import { Icon } from '@/shared/listings/Icon';
import { MyList } from '@/shared/listings/MyList';
import { passed, route } from '@/shared/listings/route';
import { rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { GoButton } from '@/shared/listings/Way';
import type { Over } from './Today';

const t = T.home;

/** The pages inside the app have a door of their own, beside the groups. */
const doors = home.extras.map((id) => ({ id, photo: assets.doors[id], mark: assets.doorMarks[id] }));

/**
 * What there is to do. One group at a time: the ranking to see or to eat, three at a time, and the rest as they come.
 * Each card is thrown to a side, yes or no; the yes go to the visitor's list, and from there to the planner or to a
 * chat. Who pays gets a card between one three and the next, labelled and without a number: the ranking is not sold.
 */
export function Picks({ dir, stops, onOver }: { dir: ReturnType<typeof useDirectory>; stops: Item[]; onOver: (over: Over) => void }) {
  const { now, items, open, go, keep } = dir;
  const [wish, setWish] = useState<Wish>(() => ({ ...ANYTHING, shelf: location.hash === '#comer' ? 'eat' : 'see' }));
  const [finding, setFinding] = useState(false);
  const [steps, setSteps] = useState<readonly { item: Item; kept: boolean }[]>([]);
  const [back, setBack] = useState<-1 | 0 | 1>(0);
  const group = wish.shelf;
  const asked = asks(wish);
  const byRank = (group === 'see' || group === 'eat') && !asked;

  // asked for from a page that is open over this one
  useEffect(() => {
    const on = () => {
      if (location.hash !== '#comer') return;
      toGroup('eat');
      document.getElementById('comer')?.scrollIntoView();
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  /** What had an answer on coming in goes last: the first ones are always new. */
  const [old] = useState(() => new Set([...route.value, ...passed.value]));
  const found = useMemo(() => {
    const late = (list: readonly Item[]) => [...list].sort((a, b) => Number(old.has(a.name)) - Number(old.has(b.name)));
    if (!byRank) return late(pile(items, wish, now.today, addDays(now.today, explore.soon), explore.every));
    const ranked = rankingOf(group as 'see' | 'eat');
    const also = items.filter((i) => i.plan === 'free' && i.shelves.includes(group as Shelf) && !ranked.some((r) => r.name === i.name));
    return [...late(ranked), ...late(also)];
  }, [items, wish, now.today]);
  const guests = byRank ? items.filter((i) => i.plan !== 'free' && (group === 'eat') === i.meal) : [];
  const answered = (name: string) => route.value.includes(name) || passed.value.includes(name);
  const left = deal(found, guests, explore.round + 1).filter((i) => !answered(i.name));
  const { three } = round(found, answered, explore.round);
  const top = left[0];
  const last = steps[steps.length - 1];
  const shelves = useMemo(() => SHELVES.filter((s) => items.some((i) => i.shelves.includes(s))), [items]);
  const list = group === 'see' || group === 'eat' ? [t.ranking, t.rankingText] : t.lists[group];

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
    <section class="hm-section hm-section--dark hm-now" id="ahora">
      <span id="comer" />
      {/* the picture of the card, blurred, lights the whole section */}
      <div class="hm-now__glow" aria-hidden="true">
        {top?.tall && <img key={top.id} src={top.tall} alt="" />}
      </div>
      <div class="hm-wrap hm-now__in">
        <header class="hm-now__head">
          <div>
            <p class="hm-kicker">{t.kicker}</p>
            <h2 class="hm-title">
              <Title a={t.title} b={t.accent} />
            </h2>
          </div>
          <div class="hm-now__side">
            <p class="hm-now__clock">
              {T.hero.clock} <time>{now.time}</time>. {now.asleep ? T.hero.asleep : T.hero.moments[now.moment]}
            </p>
            <div class="ap-tools">
              <button type="button" class="ap-find notch" aria-haspopup="dialog" onClick={() => setFinding(true)}>
                <Icon id="search" /> {t.find}
                {asked > 0 && <b>{asked}</b>}
              </button>
              {asked > 0 && (
                <button type="button" class="ap-clear" onClick={() => change({ ...ANYTHING, shelf: group })}>
                  {T.clear}
                </button>
              )}
            </div>
          </div>
        </header>

        <div class="ap-bar">
          <Groups shelves={shelves} value={group} onPick={toGroup} />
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

        <div class="hm-now__rank">
          <h3>{list[0]}</h3>
          <p>{list[1]}</p>
          <ol key={`${group}${three[0]?.id}`}>
            {three.map((i) => {
              const kept = route.value.includes(i.name);
              const no = passed.value.includes(i.name);
              return (
                <li key={i.id} class={kept ? 'is-kept' : no ? 'is-passed' : i.id === top?.id ? 'is-now' : ''}>
                  {i.day ? (
                    <b class="hm-now__date">
                      {Number(i.day.slice(8))}
                      <small>{T.agenda.months[Number(i.day.slice(5, 7)) - 1]}</small>
                    </b>
                  ) : (
                    <b>{byRank && i.rank > 0 ? i.rank : ''}</b>
                  )}
                  <button type="button" class="hm-now__open" onClick={() => open(i)}>
                    <Photo item={i} />
                    <span>
                      <strong>{i.name}</strong>
                      <small>{i.kind}</small>
                    </span>
                  </button>
                  {(kept || no) && (
                    <em aria-label={kept ? t.done.yes : t.done.no}>
                      <Icon id={kept ? 'heart' : 'skip'} />
                    </em>
                  )}
                  {i.query && <GoButton place={i} small onGo={() => go(i)} />}
                </li>
              );
            })}
          </ol>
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

        <div class="hm-now__list">
          <MyList stops={stops} saved={last?.kept ? last.item.name : undefined} onWeek={() => onOver('week')} onOpen={open} />
        </div>
      </div>

      {finding && (
        <Sheet label={t.find} onClose={() => setFinding(false)} cls="fl-find">
          <h2>{t.find}</h2>
          {search}
          <Groups shelves={shelves} value={group} onPick={toGroup} />
          <Filters wish={wish} onWish={change} />
          <p class="ap-count" role="status">
            {T.results(found.length)}
          </p>
          {found.length ? (
            <div class="ls-grid">
              {found.map((i) => (
                <Card key={i.id} item={i} plain mine={route.value.includes(i.name)} onOpen={() => open(i)} />
              ))}
            </div>
          ) : (
            <p>{T.none}</p>
          )}
          <button type="button" class="hm-btn hm-btn--brand" onClick={(e) => e.currentTarget.closest('dialog')!.close()}>
            {t.cards}
          </button>
        </Sheet>
      )}
    </section>
  );
}
