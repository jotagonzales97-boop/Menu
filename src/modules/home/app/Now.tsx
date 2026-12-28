import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { assets } from '@/config/assets';
import { exploreText as T } from '@/config/strings/explore';
import { Title } from '@/shared/brand/Chrome';
import { Photo } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { end, plan, start } from '@/shared/listings/route';
import { dayName, everything } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { shortDay, Went } from './Went';
import { useTrip } from './useTrip';
import './now.css';

const t = T.now;
/** The brand's own drawings, one for each thing to know before coming. */
const marks = [assets.doorMarks.alma, assets.doorMarks.carta, assets.doorMarks.cronicas];

/** How many said they are going. */
function Going({ id }: { id: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => void services.directory.going(id).then(setCount), [id]);
  return count > 0 ? <em>{T.going.count(count)}</em> : null;
}

/** "Today": the weather, the day of the visitor, what is coming in the city and what to know before coming. */
export function Now({ dir, onTrip }: { dir: ReturnType<typeof useDirectory>; onTrip: () => void }) {
  const { now, listings, open } = dir;
  const trip = useTrip(dir);
  const sky = trip.weatherOn(now.today);
  const has = !!plan.value || (!!start.value && end.value >= now.today);
  const here = has && trip.week.includes(now.today);
  const stops = here ? trip.stopsOn(now.today) : [];
  const coming = everything(listings, now.today, now.moment)
    .filter((i) => i.day >= now.today)
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(0, 6);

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
        {!has && (
          <>
            <p>{t.none}</p>
            <button type="button" class="hm-btn hm-btn--brand" onClick={onTrip}>
              {T.app.build}
            </button>
          </>
        )}
        {has && !stops.length && <p>{here ? t.free : `${T.plan.day(1)}: ${shortDay(trip.week[0]!)}`}</p>}
        <ul class="nw-day">
          {stops.map((s) => (
            <li key={s.name}>
              <button type="button" onClick={() => open(s.item)}>
                <Photo item={s.item} />
                <span>
                  <small>{T.plan.slots[s.slot]}</small>
                  <b>{s.name}</b>
                </span>
              </button>
              <Went stop={s} trip={trip} />
            </li>
          ))}
        </ul>
      </section>

      {coming.length > 0 && (
        <section>
          <h3>{t.events}</h3>
          <div class="nw-coming">
            {coming.map((i) => (
              <button key={i.id} type="button" class="notch" onClick={() => open(i)}>
                <Photo item={i} />
                <strong>{dayName(i.day)}</strong>
                <b>{i.name}</b>
                <Going id={i.id} />
                <span>{T.going.ask}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3>{t.before}</h3>
        <div class="nw-facts">
          {t.facts.map(([title, text], i) => (
            <article key={title} class="notch">
              <img src={marks[i]} alt="" loading="lazy" />
              <h4>{title}</h4>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
