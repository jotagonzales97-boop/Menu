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
import { shortDay } from './Went';
import { useTrip, type Stop } from './useTrip';
import { Woven } from '@/shared/loom/pieces';
import './now.css';

const t = T.now;
/** The brand's own drawings, one for each thing to know before coming. */
const marks = [assets.doorMarks.alma, assets.doorMarks.carta, assets.doorMarks.cronicas];

/** Something coming, as a post: its photo and date, how many go, "I am going" (it also goes into the trip) and a way to bring a friend. */
function Coming({ item, today, trip, onOpen }: { item: Item; today: string; trip: ReturnType<typeof useTrip>; onOpen: () => void }) {
  const [mine, setMine] = useState(() => services.directory.answerOf(item.id));
  const [count, setCount] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => void services.directory.going(item.id).then(setCount), [item.id, mine]);
  const going = mine === 'yes';
  const answer = () => {
    const next = going ? null : 'yes';
    if (next && trip.week.includes(item.day) && !trip.current.some((p) => p.name === item.name)) setPlan([...trip.current, { name: item.name, day: item.day, slot: 'dated' }]);
    void services.directory.setAnswer(item.id, next, '').then(() => setMine(next));
  };
  const invite = () => {
    const data = { text: t.inviteText(item.name, dayName(item.day)), url: `${location.origin}/#hoy` };
    if (navigator.share) void navigator.share(data).catch(() => undefined);
    else void navigator.clipboard?.writeText(`${data.text} ${data.url}`).then(() => setCopied(true));
  };
  return (
    <li class="nw-post">
      <button type="button" class="nw-post__what" onClick={onOpen}>
        <span class="nw-post__photo">
          <Photo item={item} />
          <em>
            {dayName(item.day)} · {howLong(item.day, today)}
          </em>
        </span>
        <b>{item.name}</b>
      </button>
      <p class="nw-post__who">
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <i key={i}>
            <Icon id="user" />
          </i>
        ))}
        {count ? t.going(count) : t.first}
      </p>
      <div class="nw-post__do">
        <button type="button" class="nw-post__go" aria-pressed={going} onClick={answer}>
          <Icon id={going ? 'check' : 'heart'} /> {going ? T.going.yes : T.going.ask}
        </button>
        <button type="button" onClick={invite}>
          {copied ? t.invited : t.invite}
        </button>
      </div>
    </li>
  );
}

/**
 * "Today": what is next, the day as a list to tick off, what is coming in the city (by week or month, with "I am going"
 * on each) and what to know before coming.
 */
export function Now({ dir, onTrip }: { dir: ReturnType<typeof useDirectory>; onTrip: () => void }) {
  const { now, listings, open, go } = dir;
  const trip = useTrip(dir);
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
  const [week, month] = [addDays(now.today, 7), addDays(now.today, 31)];
  const [shown, setShown] = useState(4);
  const soon = all.slice(0, shown);
  const coming = [soon.filter((i) => i.day <= week), soon.filter((i) => i.day > week && i.day <= month), soon.filter((i) => i.day > month)];
  const then = stops.filter((s) => s !== next);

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
              <Woven value={done} max={stops.length} label={t.progress(done, stops.length)} />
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
            {then.length > 0 && <h4>{t.after}</h4>}
            <ol class="nw-day">
              {then.map((s) => (
                <li key={s.name} class={went.value.includes(s.name) ? 'is-done' : ''}>
                  <button type="button" class="nw-tick" aria-pressed={went.value.includes(s.name)} aria-label={`${T.went.yes}: ${s.name}`} onClick={() => trip.mark(s.name, !went.value.includes(s.name))}>
                    <Icon id="check" />
                  </button>
                  <button type="button" class="nw-what" disabled={!s.item} onClick={() => s.item && open(s.item)}>
                    <small>{s.time ?? T.plan.slots[s.slot]}</small>
                    <b>{s.name}</b>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section>
        <h3>{t.events}</h3>
        {soon.length ? (
          coming.map(
            (list, i) =>
              list.length > 0 && (
                <div key={t.groups[i]} class="nw-group">
                  <h4>{t.groups[i]}</h4>
                  <ul class="nw-coming">
                    {list.map((x) => (
                      <Coming key={x.id} item={x} today={now.today} trip={trip} onOpen={() => open(x)} />
                    ))}
                  </ul>
                </div>
              ),
          )
        ) : (
          <p>{t.nothing}</p>
        )}
        {all.length > shown && (
          <button type="button" class="hm-btn hm-btn--ghost" onClick={() => setShown(shown + 4)}>
            {t.more}
          </button>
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
