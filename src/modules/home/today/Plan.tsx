import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { weather } from '@/config/weather';
import { trail } from '@/core/home/trail';
import { drop, freeSlot, ofDay, put, type Planned } from '@/core/listings/itinerary';
import { HOURS } from '@/core/listings/route';
import { other, suggest, type IdeaSlot } from '@/core/listings/suggest';
import { cost, shut, weekday } from '@/core/listings/week';
import { rainy, type DayWeather } from '@/core/weather/forecast';
import { Bound } from '@/shared/brand/Bound';
import { Title } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { Photo } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { routeOf } from '@/shared/listings/maps';
import { plan as saved, route, setDates, setPlan, stayDays } from '@/shared/listings/route';
import { everything, rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { GoButton } from '@/shared/listings/Way';
import { useSeen } from '../useSeen';
import './plan.css';

const t = T.plan;
const prints = trail(home.trail);

/** The sky of each part of the day, from the white of the morning to the black of the night. */
const tones: Record<IdeaSlot, string> = { morning: 'white', trip: 'white', noon: 'blush', dated: 'brand', afternoon: 'brand', night: 'black' };

const short = (day: string) => `${T.week.short[weekday(day)]} ${Number(day.slice(8))}`;

type Stop = Planned & { item: Item };

/**
 * The visitor's days, between the day they arrive and the day they leave: a walk down each one, from morning to night,
 * that follows the mascot's prints and darkens on the way. It starts as a suggestion (from the ranking, minding hours,
 * closed days, feasts and rain); whatever is moved, added or taken out makes it theirs, and it is kept on the device.
 * What they saved waits above: touched, and then a day, it goes there.
 */
export function Plan({ dir }: { dir: ReturnType<typeof useDirectory> }) {
  const { now, listings, items, open, go } = dir;
  const [at, setAt] = useState(0);
  const [holding, setHolding] = useState('');
  const [editing, setEditing] = useState('');
  const [sky, setSky] = useState<readonly DayWeather[]>([]);
  /** What was changed for another: not offered again while there is something else. */
  const turnedDown = useRef(new Set<string>());

  useEffect(() => {
    let alive = true;
    void services.weather.forecast().then((f) => alive && setSky(f));
    return () => {
      alive = false;
    };
  }, []);

  const week = stayDays(now.today);
  const arrive = week[0]!;
  /** Dates are read from the day of arrival on. */
  const pool = useMemo(() => {
    const dated = everything(listings, arrive, now.moment).filter((i) => i.day);
    const trips = everything([], arrive, now.moment).filter((i) => i.trip && !i.day);
    return [...dated, ...rankingOf('see'), ...rankingOf('eat'), ...trips];
  }, [listings, arrive]);
  const things = useMemo(() => new Map([...items, ...pool].map((i) => [i.name, i])), [items, pool]);

  const weatherOn = (day: string) => sky.find((s) => s.day === day);
  const days = week.map((day) => ({ day, rainy: rainy(weatherOn(day)) }));
  const ideas = (from: readonly Item[]): Planned[] => suggest<Item>(from, days).flatMap((d) => d.stops.map((s) => ({ name: s.item.name, day: d.day, slot: s.slot })));

  const own = saved.value?.filter((p) => week.includes(p.day) && things.has(p.name)) ?? [];
  const mine = own.length > 0;
  const current: Planned[] = mine ? saved.value! : ideas(pool);

  const shown = Math.min(at, week.length - 1);
  const day = week[shown]!;
  const forecast = weatherOn(day);
  const stops: Stop[] = ofDay(current, day).flatMap((p) => {
    const item = things.get(p.name);
    return item ? [{ ...p, item }] : [];
  });
  const planned = new Set(current.filter((p) => week.includes(p.day)).map((p) => p.name));
  const waiting = (names: readonly string[]) => names.flatMap((n) => (planned.has(n) ? [] : (things.get(n) ?? [])));
  const kept = waiting(route.value).filter((i) => !i.day || week.includes(i.day));
  const tray = [
    [t.mine, kept],
    [t.ideas, waiting(pool.filter((i) => (i.trip || i.day) && !route.value.includes(i.name)).map((i) => i.name)).filter((i) => !i.day || week.includes(i.day))],
  ] as const;
  const held = holding ? things.get(holding) : undefined;

  const fits = (item: Item, to: string) => !item.day || item.day === to;
  const place = (name: string, to: string, slot?: IdeaSlot) => {
    const item = things.get(name)!;
    if (!fits(item, to)) return;
    // on a day that was only suggested, a trip takes it: what was proposed there gives way, dinner stays
    const base = !mine && item.trip ? current.filter((p) => p.day !== to || p.slot === 'night') : current;
    setPlan(put(base, name, to, slot ?? freeSlot(item, ofDay(base, to))));
    setAt(week.indexOf(to));
    setHolding('');
    setEditing('');
  };
  const change = (stop: Stop) => {
    turnedDown.current.add(stop.name);
    const there = current.map((p) => p.name);
    const find = () => other(pool, stop.item, stop.slot, days[shown]!, new Set([...there, ...turnedDown.current]));
    let next = find();
    if (!next) {
      // all of them seen: round again
      turnedDown.current = new Set([stop.name]);
      next = find();
    }
    if (next) setPlan(put(drop(current, stop.name), next.name, day, stop.slot));
    setEditing('');
  };
  const fill = () => {
    const taken = new Set(current.map((p) => p.name));
    setPlan([...current, ...ideas(pool.filter((i) => !taken.has(i.name))).filter((p) => p.day === day)]);
  };

  const line = useSeen<HTMLOListElement>({ share: 0.2, key: `${day}${stops.map((s) => s.name).join()}` });
  const map = routeOf(stops.map((s) => s.item));
  const total = cost(stops.map((s) => s.item));
  const price = (item: Item) => (item.from > 0 ? T.deck.from(item.from) : item.free ? T.free : '');
  const dragged = (e: DragEvent) => e.dataTransfer?.getData('text/plain') ?? '';
  const drag = (name: string) => (e: DragEvent) => e.dataTransfer?.setData('text/plain', name);
  const last = stops.length ? tones[stops[stops.length - 1]!.slot] : 'white';

  return (
    <section class="pn" id="plan">
      <div class="pn-head">
        <div class="hm-wrap">
          <header class="hm-center">
            <p class="hm-kicker">{t.kicker}</p>
            <h2 class="hm-title">
              <Title a={t.title} b={t.accent} />
            </h2>
            <p class="hm-text">{t.text}</p>
          </header>

          <div class="pn-dates">
            <label class="notch">
              {t.arrive}
              <input type="date" min={now.today} value={arrive} onChange={(e) => (setDates(e.currentTarget.value > now.today ? e.currentTarget.value : '', week[week.length - 1]! >= e.currentTarget.value ? week[week.length - 1]! : ''), setAt(0))} />
            </label>
            <label class="notch">
              {t.leave}
              <input type="date" min={arrive} value={week[week.length - 1]} onChange={(e) => setDates(arrive > now.today ? arrive : '', e.currentTarget.value)} />
            </label>
            <strong>{t.days(week.length)}</strong>
          </div>

          {(tray[0][1].length > 0 || tray[1][1].length > 0) && (
            <div class="pn-tray">
              <p>{t.tray}</p>
              <div class="pn-tray__row">
                {tray.map(
                  ([label, list]) =>
                    list.length > 0 && (
                      <div key={label} class="pn-tray__group" role="group" aria-label={label}>
                        <span>{label}</span>
                        {list.map((i) => (
                          <button key={i.id} type="button" class={holding === i.name ? 'is-on' : ''} aria-pressed={holding === i.name} draggable onDragStart={drag(i.name)} onClick={() => setHolding(holding === i.name ? '' : i.name)}>
                            <Photo item={i} />
                            <b>{i.name}</b>
                          </button>
                        ))}
                      </div>
                    ),
                )}
              </div>
            </div>
          )}

          <div class="pn-pick">
            {held && (
              <p role="status">
                <strong>{t.holding(held.name)}</strong>
                <button type="button" onClick={() => setHolding('')}>
                  {t.cancel}
                </button>
              </p>
            )}
            <div class="pn-days" role="group" aria-label={t.days(week.length)}>
              {week.map((d, i) => {
                const w = weatherOn(d);
                const can = !held || fits(held, d);
                return (
                  <button
                    key={d}
                    type="button"
                    class={`notch${i === shown ? ' is-on' : ''}${held && can ? ' is-open' : ''}`}
                    aria-pressed={i === shown}
                    disabled={!can}
                    onClick={() => (held ? place(held.name, d) : (setAt(i), setEditing('')))}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (things.has(dragged(e))) place(dragged(e), d);
                    }}
                  >
                    <strong>{t.day(i + 1)}</strong>
                    <small>{short(d)}</small>
                    {held && can ? (
                      <em>{t.here}</em>
                    ) : (
                      w && (
                        <span>
                          <Icon id={w.sky} /> {w.max}°
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <p class="pn-sky" role="status">
            {forecast ? (
              <>
                <Icon id={forecast.sky} />
                <strong>
                  {t.sky[forecast.sky]}, {forecast.min === forecast.max ? `${forecast.max}°` : `${forecast.min}° / ${forecast.max}°`}.
                </strong>{' '}
                {days[shown]!.rainy ? t.wet : t.dry}
              </>
            ) : (
              t.unknown
            )}
          </p>
        </div>
      </div>

      <ol class="pn-line" key={day} ref={line} onDragOver={(e) => e.preventDefault()} onDrop={(e) => things.has(dragged(e)) && place(dragged(e), day)}>
        {stops.map((s, i) => (
          <li key={s.name} class="pn-stop" data-seen data-tone={tones[s.slot]} data-from={i ? tones[stops[i - 1]!.slot] : 'white'}>
            <button type="button" class="pn-stop__photo" aria-label={s.name} onClick={() => open(s.item)}>
              <Portal {...home.day[(shown + i) % home.day.length]!} lazy>
                <Photo item={s.item} />
              </Portal>
            </button>
            <div class="pn-stop__trail" aria-hidden="true">
              {prints.map((p, n) => (
                <i key={n} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--scene-x': p.x, rotate: `${p.turn}deg`, '--scene-step': n }}>
                  <Bound />
                </i>
              ))}
            </div>
            <div class="pn-stop__words">
              <p class="pn-stop__slot">{t.slots[s.slot]}</p>
              <h3>{s.name}</h3>
              <p>
                {s.item.kind}
                {price(s.item) && <em>{price(s.item)}</em>}
              </p>
              {shut(s.item, day) && <strong class="pn-stop__shut">{T.week.closed}</strong>}
              <div class="pn-stop__go">
                {s.item.query && <GoButton place={s.item} onGo={() => go(s.item)} />}
                {s.item.day && (
                  <button type="button" class="pn-stop__move" onClick={() => open(s.item)}>
                    {T.going.ask}
                  </button>
                )}
                <button type="button" class="pn-stop__move" aria-expanded={editing === s.name} aria-label={t.changeOne(s.name)} onClick={() => setEditing(editing === s.name ? '' : s.name)}>
                  <Icon id="turn" /> {t.change}
                </button>
              </div>
              {editing === s.name && (
                <div class="pn-edit notch">
                  {s.item.day ? (
                    <p>{t.fixed}</p>
                  ) : (
                    <>
                      {week.length > 1 && (
                        <div role="group" aria-label={t.toDay}>
                          <span>{t.toDay}</span>
                          {week.map(
                            (d, n) =>
                              d !== day && (
                                <button key={d} type="button" title={short(d)} onClick={() => place(s.name, d)}>
                                  {t.day(n + 1)}
                                </button>
                              ),
                          )}
                        </div>
                      )}
                      {!s.item.trip && (
                        <div role="group" aria-label={t.toHour}>
                          <span>{t.toHour}</span>
                          {HOURS.map((h) => (
                            <button key={h} type="button" class={h === s.slot ? 'is-on' : ''} aria-pressed={h === s.slot} onClick={() => place(s.name, day, h)}>
                              {T.when[h]}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  <div>
                    {!s.item.day && (
                      <button type="button" onClick={() => change(s)}>
                        {t.another}
                      </button>
                    )}
                    <button type="button" onClick={() => open(s.item)}>
                      {t.more}
                    </button>
                    <button type="button" onClick={() => (setPlan(drop(current, s.name)), setEditing(''))}>
                      {t.remove}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
        {!stops.length && (
          <li class="pn-none">
            <p>{t.none}</p>
            <button type="button" class="hm-btn hm-btn--brand" onClick={fill}>
              {t.fill}
            </button>
          </li>
        )}
      </ol>

      {/* the day ends in the black the house begins in */}
      <div class="pn-end" data-from={last}>
        <div class="hm-wrap">
          {total > 0 && <p>{t.cost(total)}</p>}
          {map && (
            <a class="hm-btn hm-btn--brand" href={map} target="_blank" rel="noopener">
              {t.route}
            </a>
          )}
          {mine && (
            <button type="button" class="pn-link" onClick={() => (setPlan(null), (turnedDown.current = new Set()))}>
              {t.reset}
            </button>
          )}
          <a class="pn-credit" href={weather.credit} target="_blank" rel="noopener">
            {t.credit}
          </a>
        </div>
      </div>
    </section>
  );
}
