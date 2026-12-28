import { useRef, useState } from 'preact/hooks';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { weather } from '@/config/weather';
import { trail } from '@/core/home/trail';
import { drop, freeSlot, ofDay, put } from '@/core/listings/itinerary';
import { HOURS } from '@/core/listings/route';
import { other, type IdeaSlot } from '@/core/listings/suggest';
import { cost, shut } from '@/core/listings/week';
import { Bound } from '@/shared/brand/Bound';
import { Portal } from '@/shared/brand/Portal';
import { Photo, Sheet } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { routeOf } from '@/shared/listings/maps';
import { end, plan as saved, route, setDates, setPlan, start } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { GoButton } from '@/shared/listings/Way';
import { useSeen } from '../useSeen';
import { Dates } from './Dates';
import { shortDay, Went } from './Went';
import { useTrip, type Stop } from './useTrip';
import './trip.css';

const t = T.plan;
const prints = trail(home.trail);

/** The sky of each part of the day, from the white of the morning to the black of the night. */
const tones: Record<IdeaSlot, string> = { morning: 'white', trip: 'white', noon: 'blush', dated: 'brand', afternoon: 'brand', night: 'black' };

const short = shortDay;

/**
 * "My trip": first the dates, then each day as a walk from morning to night that follows the mascot's prints and darkens
 * on the way. What was kept is added with one button, and a day that has come asks how it went.
 */
export function Trip({ dir, onGuide }: { dir: ReturnType<typeof useDirectory>; onGuide: () => void }) {
  const { now, open, go } = dir;
  const trip = useTrip(dir);
  const { week, pool, things, days, ideas, mine, current, stopsOn, weatherOn } = trip;
  const [at, setAt] = useState(() => Math.max(0, week.indexOf(now.today)));
  const [dating, setDating] = useState(() => !saved.value && (!end.value || end.value < now.today));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState('');
  /** What was changed for another: not offered again while there is something else. */
  const turnedDown = useRef(new Set<string>());

  const shown = Math.min(at, week.length - 1);
  const day = week[shown]!;
  const forecast = weatherOn(day);
  const stops = stopsOn(day);
  const planned = new Set(current.filter((p) => week.includes(p.day)).map((p) => p.name));
  const waiting = (list: readonly Item[]) => list.filter((i) => !planned.has(i.name) && (!i.day || i.day === day));
  const extra = [
    [t.mine, waiting(route.value.flatMap((n) => things.get(n) ?? []))],
    [t.ideas, waiting(pool.filter((i) => (i.trip || i.day) && !route.value.includes(i.name)))],
  ] as const;

  const place = (name: string, to: string, slot?: IdeaSlot) => {
    const item = things.get(name)!;
    if (item.day && item.day !== to) return;
    // on a day that was only suggested, a trip takes it: what was proposed there gives way, dinner stays
    const base = !mine && item.trip ? current.filter((p) => p.day !== to || p.slot === 'night') : current;
    setPlan(put(base, name, to, slot ?? freeSlot(item, ofDay(base, to))));
    setAt(week.indexOf(to));
    setAdding(false);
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

  const line = useSeen<HTMLOListElement>({ share: 0.2, key: `${dating}${day}${stops.map((s) => s.name).join()}` });
  const map = routeOf(stops.map((s) => s.item));
  const total = cost(stops.map((s) => s.item));
  const price = (item: Item) => (item.from > 0 ? T.deck.from(item.from) : item.free ? T.free : '');
  const last = stops.length ? tones[stops[stops.length - 1]!.slot] : 'white';

  if (dating) {
    return (
      <Dates
        today={now.today}
        from={start.value}
        to={end.value}
        onGuide={onGuide}
        onDone={(from, to) => {
          setDates(from, to);
          setAt(0);
          setDating(false);
        }}
      />
    );
  }

  return (
    <div class="pn">
      <div class="pn-head">
        <div class="hm-wrap">
          <header class="pn-top">
            <p>
              <strong>{t.days(week.length)}</strong>
              <span>
                {short(week[0]!)} – {short(week[week.length - 1]!)}
              </span>
            </p>
            <button type="button" onClick={() => setDating(true)}>
              {t.change_dates}
            </button>
          </header>

          <div class="pn-days" role="group" aria-label={t.days(week.length)}>
            {week.map((d, i) => {
              const w = weatherOn(d);
              const there = stopsOn(d);
              return (
                <button key={d} type="button" class={`notch${i === shown ? ' is-on' : ''}`} aria-pressed={i === shown} onClick={() => (setAt(i), setEditing(''))}>
                  {there[0] && <Photo item={there[0].item} />}
                  <strong>{t.day(i + 1)}</strong>
                  <small>{short(d)}</small>
                  <span>
                    {w && (
                      <>
                        <Icon id={w.sky} /> {w.max}°
                      </>
                    )}
                  </span>
                  <em>{t.stops(there.length)}</em>
                </button>
              );
            })}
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
          <button type="button" class="hm-btn hm-btn--ghost" aria-haspopup="dialog" onClick={() => setAdding(true)}>
            {t.add}
          </button>
        </div>
      </div>

      <ol class="pn-line" key={day} ref={line}>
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
              {day <= now.today && <Went stop={s} trip={trip} />}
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

      {/* on the last day, what is left is a reason to stay */}
      {shown === week.length - 1 && day <= now.today && trip.waiting.length > 0 && (
        <p class="pn-left">
          {T.went.left(trip.waiting.length)}
          <a class="hm-btn hm-btn--brand" href="/lodging">
            {T.went.stay}
          </a>
        </p>
      )}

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
      {adding && (
        <Sheet label={t.add} onClose={() => setAdding(false)} cls="pn-add">
          <h2>{t.add}</h2>
          {extra.every(([, list]) => !list.length) && <p>{t.addEmpty}</p>}
          {extra.map(
            ([label, list]) =>
              list.length > 0 && (
                <section key={label}>
                  <h3>{label}</h3>
                  {list.map((i) => (
                    <button key={i.id} type="button" onClick={() => place(i.name, day)}>
                      <Photo item={i} />
                      <b>{i.name}</b>
                    </button>
                  ))}
                </section>
              ),
          )}
        </Sheet>
      )}
    </div>
  );
}
