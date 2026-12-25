import { useMemo, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { deal, round } from '@/core/listings/shelf';
import { Title } from '@/shared/brand/Chrome';
import { Photo } from '@/shared/listings/Card';
import { Deck } from '@/shared/listings/Deck';
import { Icon } from '@/shared/listings/Icon';
import { MyList } from '@/shared/listings/MyList';
import { passed, route } from '@/shared/listings/route';
import { rankingOf, type Item } from '@/shared/listings/show';
import { useDirectory } from '@/shared/listings/useDirectory';

type Group = 'see' | 'eat';
const t = T.home;

/**
 * The quick way to plan: the ranking of the city, to see or to eat, three at a time. Each one is thrown to a side, yes
 * or no; the yes go to the visitor's list, and from there to the planner or to a chat. Who pays gets a card between one
 * three and the next, labelled and without a number: the ranking is not sold.
 */
export function Now() {
  const { now, items, open, go, keep, sheet } = useDirectory(services.directory);
  const [group, setGroup] = useState<Group>('see');
  const [steps, setSteps] = useState<readonly { item: Item; kept: boolean }[]>([]);
  const [back, setBack] = useState<-1 | 0 | 1>(0);

  /** What had an answer on coming in goes last: the first three are always new ones. */
  const [old] = useState(() => new Set([...route.value, ...passed.value]));
  const ranked = useMemo(() => [...rankingOf(group)].sort((a, b) => Number(old.has(a.name)) - Number(old.has(b.name))), [group]);
  const guests = items.filter((i) => i.plan !== 'free' && (group === 'eat') === i.meal);
  const answered = (name: string) => route.value.includes(name) || passed.value.includes(name);
  const left = deal(ranked, guests, explore.round + 1).filter((i) => !answered(i.name));
  const { three } = round(ranked, answered, explore.round);
  const top = left[0];
  const stops = route.value.map((name) => items.find((i) => i.name === name)).filter((i): i is Item => !!i);
  const last = steps[steps.length - 1];

  const pick = (to: Group) => {
    setBack(0);
    setSteps([]);
    setGroup(to);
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
  const other: Group = group === 'see' ? 'eat' : 'see';

  return (
    <section class="hm-section hm-section--dark hm-now" id="ahora">
      {/* the picture of the card, blurred, lights the whole section */}
      <div class="hm-now__glow" aria-hidden="true">
        {top?.tall && <img key={top.id} src={top.tall} alt="" />}
      </div>
      <div class="hm-wrap hm-now__in">
        <header class="hm-now__head">
          <p class="hm-kicker">{t.kicker}</p>
          <h2 class="hm-title">
            <Title a={t.title} b={t.accent} />
          </h2>
          <p class="hm-now__clock">
            {T.hero.clock} <time>{now.time}</time>. {now.asleep ? T.hero.asleep : T.hero.moments[now.moment]}
          </p>
          <div class="hm-now__pick" role="group" aria-label={t.group}>
            {(['see', 'eat'] as const).map((g) => (
              <button key={g} type="button" class={`notch${g === group ? ' is-on' : ''}`} aria-pressed={g === group} onClick={() => pick(g)}>
                {t.groups[g]}
              </button>
            ))}
          </div>
        </header>

        <div class="hm-now__rank">
          <h3>{t.ranking}</h3>
          <p>{t.rankingText}</p>
          <ol key={`${group}${three[0]?.id}`}>
            {three.map((i) => {
              const kept = route.value.includes(i.name);
              const no = passed.value.includes(i.name);
              return (
                <li key={i.id} class={kept ? 'is-kept' : no ? 'is-passed' : i.id === top?.id ? 'is-now' : ''}>
                  <b>{i.rank}</b>
                  <button type="button" onClick={() => open(i)}>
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
                </li>
              );
            })}
          </ol>
        </div>

        <div class="hm-now__deck">
          <Deck key={group} items={left} today={now.today} moment={now.asleep ? undefined : now.moment} back={back} canUndo={steps.length > 0} onDecide={decide} onUndo={undo} onOpen={open} onGo={go}>
            <div class="hm-now__end notch">
              <h3>
                <Title a={T.deck.done} b={T.deck.doneAccent} />
              </h3>
              <p>{T.deck.doneText}</p>
              <button type="button" class="hm-btn hm-btn--brand" onClick={() => pick(other)}>
                {t.other[group]}
              </button>
              <button
                type="button"
                class="hm-btn hm-btn--ghost"
                onClick={() => {
                  setBack(0);
                  setSteps([]);
                  passed.value = [];
                }}
              >
                {T.deck.again}
              </button>
            </div>
          </Deck>
        </div>

        <div class="hm-now__list">
          <MyList stops={stops} saved={last?.kept ? last.item.name : undefined} onOpen={open} />
          <a class="hm-now__all" href="/explore">
            {t.all}
          </a>
        </div>
      </div>
      {sheet}
    </section>
  );
}

