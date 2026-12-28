import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { assets } from '@/config/assets';
import { exploreText as T } from '@/config/strings/explore';
import { HOURS } from '@/core/listings/route';
import { addDays } from '@/core/lodging/quote';
import { Title } from '@/shared/brand/Chrome';
import { Photo } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { end, plan, setPlan, start, went } from '@/shared/listings/route';
import { dayName, everything, howLong, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { GoButton } from '@/shared/listings/Way';
import { shortDay, Went } from './Went';
import { useTrip, type Stop } from './useTrip';
import './now.css';

const t = T.now;
/** The brand's own drawings, one for each thing to know before coming. */
const marks = [assets.doorMarks.alma, assets.doorMarks.carta, assets.doorMarks.cronicas];

/** Something coming: how long to it, whether one goes, and a place for it in the trip. */
function Coming({ item, today, trip, onOpen }: { item: Item; today: string; trip: ReturnType<typeof useTrip>; onOpen: () => void }) {
  const [mine, setMine] = useState(() => services.directory.answerOf(item.id));
  const [count, setCount] = useState(0);
  useEffect(() => void services.directory.going(item.id).then(setCount), [item.id, mine]);
  const going = mine === 'yes';
  const inTrip = trip.current.some((p) => p.name === item.name);
  return (
    <article class="nw-event notch">
      <button type="button" class="nw-event__what" onClick={onOpen}>
        <Photo item={item} />
        <em>{howLong(item.day, today)}</em>
        <strong>{dayName(item.day)}</strong>
        <b>{item.name}</b>
      </button>
      <button type="button" class="nw-event__go" aria-pressed={going} onClick={() => void services.directory.setAnswer(item.id, going ? null : 'yes', '').then(() => setMine(going ? null : 'yes'))}>
        <Icon id={going ? 'check' : 'heart'} /> {going ? T.going.yes : T.going.ask}
      </button>
      {count > 0 && <small>{T.going.count(count)}</small>}
      {trip.week.includes(item.day) && (
        <button type="button" class="nw-event__add" disabled={inTrip} onClick={() => setPlan([...trip.current, { name: item.name, day: item.day, slot: 'dated' }])}>
          {inTrip ? t.added : t.addTrip}
        </button>
      )}
    </article>
  );
}

/**
 * "Today": what is next, the day as a list to tick off, what is coming in the city (by week or month, with "I am going"
 * on each) and what to know before coming.
 */
export function Now({ dir, onTrip }: { dir: ReturnType<typeof useDirectory>; onTrip: () => void }) {
  const { now, listings, open, go } = dir;
  const trip = useTrip(dir);
  const [range, setRange] = useState(0);
  const sky = trip.weatherOn(now.today);
  const has = !!plan.value || (!!start.value && end.value >= now.today);
  const here = has && trip.week.includes(now.today);
  const stops = here ? trip.stopsOn(now.today) : [];
  const done = stops.filter((s) => went.value.includes(s.name)).length;
  const pending = stops.filter((s) => !went.value.includes(s.name));
  const hour = HOURS.indexOf(now.moment as (typeof HOURS)[number]);
  /** What is on now or comes after; else what was left behind. */
  const next: Stop | undefined = pending.find((s) => HOURS.indexOf(s.slot as (typeof HOURS)[number]) >= hour) ?? pending[0];
  const all = everything(listings, now.today, now.moment)
    .filter((i) => i.day >= now.today)
    .sort((a, b) => a.day.localeCompare(b.day));
  const within = (days: number) => (days ? all.filter((i) => i.day <= addDays(now.today, days)) : all);
  const coming = within(t.ranges[range]![0]).slice(0, 8);

  return (
    <div class="nw hm-wrap">
      <header>
        <h2 class="hm-title">
          <Title a={t.title} b={t.accent} />
        </h2>
        <p>
          {shortDay(now.today)}
          {sky && (
            <>
              {' · '}
              <Icon id={sky.sky} /> {T.plan.sky[sky.sky]}, {sky.max}°
            </>
          )}
        </p>
      </header>

      <section>
        <h3>{t.yours}</h3>
        {!stops.length && (
          <>
            <p>{!has ? t.none : here ? t.free : `${T.plan.day(1)}: ${shortDay(trip.week[0]!)}`}</p>
            <button type="button" class="hm-btn hm-btn--brand" onClick={onTrip}>
              {T.app.build}
            </button>
          </>
        )}
        {stops.length > 0 && (
          <>
            <div class="nw-progress">
              <progress max={stops.length} value={done} />
              <span role="status">{done === stops.length ? t.all : t.progress(done, stops.length)}</span>
            </div>
            {next && (
              <div class="nw-next notch">
                {next.item && <Photo item={next.item} />}
                <div>
                  <small>
                    {t.next} · {next.time ?? T.plan.slots[next.slot]}
                  </small>
                  <b>{next.name}</b>
                  <div>
                    <button type="button" class="nw-next__done" onClick={() => trip.mark(next.name, true)}>
                      <Icon id="check" /> {T.went.yes}
                    </button>
                    {next.item?.query && <GoButton place={next.item} onGo={() => go(next.item!)} />}
                  </div>
                </div>
              </div>
            )}
            <ol class="nw-day">
              {stops.map((s) => (
                <li key={s.name} class={went.value.includes(s.name) ? 'is-done' : ''}>
                  <button type="button" class="nw-tick" aria-pressed={went.value.includes(s.name)} aria-label={`${T.went.yes}: ${s.name}`} onClick={() => trip.mark(s.name, !went.value.includes(s.name))}>
                    <Icon id="check" />
                  </button>
                  <button type="button" class="nw-what" disabled={!s.item} onClick={() => s.item && open(s.item)}>
                    <small>{s.time ?? T.plan.slots[s.slot]}</small>
                    <b>{s.name}</b>
                  </button>
                  {!went.value.includes(s.name) && <Went stop={s} trip={trip} />}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section>
        <h3>{t.events}</h3>
        <div class="nw-ranges" role="group" aria-label={t.events}>
          {t.ranges.map(([days, label], i) => (
            <button key={days} type="button" aria-pressed={i === range} onClick={() => setRange(i)}>
              {label} <b>{within(days).length}</b>
            </button>
          ))}
        </div>
        {coming.length ? (
          <div class="nw-coming">
            {coming.map((i) => (
              <Coming key={i.id} item={i} today={now.today} trip={trip} onOpen={() => open(i)} />
            ))}
          </div>
        ) : (
          <p>{t.nothing}</p>
        )}
      </section>

      <section>
        <h3>{t.before}</h3>
        <div class="nw-facts">
          {t.facts.map(([title, text], i) => (
            <details key={title} class="notch">
              <summary>
                <img src={marks[i]} alt="" loading="lazy" />
                <h4>{title}</h4>
              </summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
