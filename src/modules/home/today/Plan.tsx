import { useEffect, useMemo, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { explore } from '@/config/explore';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { weather } from '@/config/weather';
import { suggest, type IdeaSlot } from '@/core/listings/suggest';
import { stay, weekday } from '@/core/listings/week';
import { rainy, type DayWeather } from '@/core/weather/forecast';
import { Bound } from '@/shared/brand/Bound';
import { Title } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { Photo } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { days as chosen, hours, notes, route, setRoute, setStart, setWeek, start } from '@/shared/listings/route';
import { routeOf, sendUrl } from '@/shared/listings/send';
import { everything, rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { GoButton } from '@/shared/listings/Way';

const t = T.plan;
const lengths = Array.from({ length: explore.stay }, (_, i) => i + 1);

/**
 * "How many days are you staying?": each day proposed from the ranking, with the hour of each thing, what is closed
 * left out, what falls on that date put in, and the sky in mind. What does not convince is changed; the whole plan is
 * kept in the visitor's week.
 */
export function Plan({ dir, onWeek }: { dir: ReturnType<typeof useDirectory>; onWeek: () => void }) {
  const { now, listings, open, go } = dir;
  const [count, setCount] = useState(3);
  const [at, setAt] = useState(0);
  const [swapped, setSwapped] = useState<readonly string[]>([]);
  const [sky, setSky] = useState<readonly DayWeather[]>([]);
  const arrive = start.value > now.today ? start.value : now.today;

  useEffect(() => {
    let alive = true;
    void services.weather.forecast().then((f) => alive && setSky(f));
    return () => {
      alive = false;
    };
  }, []);

  /** Dates are read from the day of arrival on. */
  const pool = useMemo(() => {
    const dated = everything(listings, arrive, now.moment).filter((i) => i.day);
    const sights = rankingOf('see');
    const trips = everything([], arrive, now.moment).filter((i) => i.trip && !i.day);
    return [...dated, ...sights, ...rankingOf('eat'), ...trips];
  }, [listings, arrive]);

  const week = stay(arrive, count);
  const weatherOn = (day: string) => sky.find((s) => s.day === day);
  const plan = suggest<Item>(pool, week.map((day) => ({ day, rainy: rainy(weatherOn(day)) })), swapped);
  const shown = Math.min(at, plan.length - 1);
  const today = plan[shown]!;
  const forecast = weatherOn(today.day);

  const short = (day: string) => `${T.week.short[weekday(day)]} ${Number(day.slice(8))}`;
  const all = plan.flatMap((d) => d.stops.map((s) => ({ ...s, day: d.day })));
  const asWeek = () => ({
    days: Object.fromEntries(all.map((s) => [s.item.name, s.day])),
    hours: Object.fromEntries(all.flatMap((s) => (s.slot === 'dated' || s.slot === 'trip' ? [] : [[s.item.name, s.slot]]))),
  });
  const keep = () => {
    const mine = asWeek();
    all.forEach((s) => route.value.includes(s.item.name) || (s.item.listed && services.directory.track(s.item.id, 'saves')));
    setRoute([...new Set([...route.value, ...all.map((s) => s.item.name)])]);
    setStart(arrive > now.today ? arrive : '');
    setWeek({ days: { ...chosen.value, ...mine.days }, hours: { ...hours.value, ...mine.hours } });
    onWeek();
  };
  const send = () => sendUrl({ stops: all.map((s) => s.item), days: week, chosen: asWeek().days, hours: asWeek().hours, notes: notes.value });
  const map = routeOf(today.stops.map((s) => s.item));
  const price = (item: Item) => (item.from > 0 ? T.deck.from(item.from) : item.free ? T.free : '');
  const slot = (s: IdeaSlot) => t.slots[s];

  return (
    <section class="hm-section ap-plan" id="plan">
      <div class="hm-wrap">
        <header class="hm-center">
          <p class="hm-kicker">{t.kicker}</p>
          <h2 class="hm-title">
            <Title a={t.title} b={t.accent} />
          </h2>
          <p class="hm-text">{t.text}</p>
        </header>

        <div class="ap-plan__ask">
          <div class="ap-plan__count" role="group" aria-label={t.title}>
            {lengths.map((n) => (
              <button key={n} type="button" class={`notch${n === count ? ' is-on' : ''}`} aria-pressed={n === count} aria-label={t.days(n)} onClick={() => setCount(n)}>
                {n}
              </button>
            ))}
          </div>
          <label class="ap-plan__arrive notch">
            {t.arrive}
            <input
              type="date"
              min={now.today}
              value={arrive}
              onChange={(e) => {
                setStart(e.currentTarget.value > now.today ? e.currentTarget.value : '');
                setAt(0);
              }}
            />
          </label>
        </div>

        <div class="ap-plan__days" role="group" aria-label={t.days(count)}>
          {plan.map((d, i) => {
            const w = weatherOn(d.day);
            return (
              <button key={d.day} type="button" class={`notch${i === shown ? ' is-on' : ''}`} aria-pressed={i === shown} onClick={() => setAt(i)}>
                <strong>{t.day(i + 1)}</strong>
                <small>{short(d.day)}</small>
                {w && (
                  <span>
                    <Icon id={w.sky} /> {w.max}°
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p class={`ap-plan__sky${today.rainy ? ' is-wet' : ''}`} role="status">
          {forecast ? (
            <>
              <Icon id={forecast.sky} />
              <strong>
                {t.sky[forecast.sky]}, {forecast.min === forecast.max ? `${forecast.max}°` : `${forecast.min}° / ${forecast.max}°`}.
              </strong>{' '}
              {today.rainy ? t.wet : t.dry}
            </>
          ) : (
            t.unknown
          )}
        </p>

        <ol class="ap-plan__stops" key={today.day}>
          {today.stops.map((s, i) => (
            <li key={s.item.id} style={{ '--scene-step': i }}>
              <p class="ap-plan__slot">{slot(s.slot)}</p>
              <button type="button" class="ap-plan__photo" aria-label={s.item.name} onClick={() => open(s.item)}>
                <Portal stone={home.day[(shown + i) % home.day.length]!.stone} height={1} lazy>
                  <Photo item={s.item} />
                </Portal>
              </button>
              <div class="ap-plan__words">
                <button type="button" onClick={() => open(s.item)}>
                  <strong>{s.item.name}</strong>
                  <small>{s.item.kind}</small>
                  {price(s.item) && <em>{price(s.item)}</em>}
                </button>
                <div>
                  {s.item.query && <GoButton place={s.item} onGo={() => go(s.item)} />}
                  <button type="button" class="ap-plan__swap" aria-label={t.swapOne(s.item.name)} onClick={() => setSwapped([...swapped, s.item.name])}>
                    <Icon id="undo" /> {t.swap}
                  </button>
                </div>
              </div>
              <span class="ap-plan__paw" aria-hidden="true">
                <Bound />
              </span>
            </li>
          ))}
          {!today.stops.length && <li class="ap-plan__none">{t.none}</li>}
        </ol>

        <div class="ap-plan__go">
          <button type="button" class="hm-btn hm-btn--brand" onClick={keep}>
            {t.keep}
          </button>
          <a class="hm-btn hm-btn--black" href={send()} target="_blank" rel="noopener">
            {t.send}
          </a>
          {map && (
            <a class="ap-plan__link" href={map} target="_blank" rel="noopener">
              {t.route}
            </a>
          )}
          {swapped.length > 0 && (
            <button type="button" class="ap-plan__link" onClick={() => setSwapped([])}>
              {t.reset}
            </button>
          )}
        </div>
        <p class="ap-plan__credit">
          <a href={weather.credit} target="_blank" rel="noopener">
            {t.credit}
          </a>
        </p>
      </div>
    </section>
  );
}
