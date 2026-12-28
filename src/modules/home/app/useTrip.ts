import { useEffect, useMemo, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { ofDay, type Planned } from '@/core/listings/itinerary';
import { HOURS } from '@/core/listings/route';
import { suggest, type IdeaSlot } from '@/core/listings/suggest';
import { rainy, type DayWeather } from '@/core/weather/forecast';
import { hours, plan as saved, route, setWent, stayDays, went } from '@/shared/listings/route';
import { everything, rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';

/** One thing on a day: a place of the city, or something of the visitor's own. */
export type Stop = Planned & { item?: Item };

/**
 * The days of the visit. What stands on them is only what the visitor put there; for the parts of a day still free there
 * is a suggestion (liked things first, then the ranking, minding hours, closed days, feasts, rain and the hours of
 * arriving and leaving), to be taken or not.
 */
export function useTrip(dir: ReturnType<typeof useDirectory>) {
  const { now, listings, items } = dir;
  const [sky, setSky] = useState<readonly DayWeather[]>([]);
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

  const current: Planned[] = saved.value ?? [];
  const stopsOn = (day: string): Stop[] =>
    ofDay(current, day).flatMap((p): Stop[] => {
      if (p.own) return [p];
      const item = things.get(p.name);
      return item ? [{ ...p, item }] : [];
    });
  const planned = new Set(current.filter((p) => week.includes(p.day)).map((p) => p.name));

  /** Whether one is in the city for that part of that day. */
  const there = (day: string, slot: IdeaSlot): boolean => {
    const at = HOURS.indexOf(slot as (typeof HOURS)[number]);
    if (at < 0) return true;
    return !(day === week[0] && at < HOURS.indexOf(hours.value.arrive)) && !(day === week[week.length - 1] && at > HOURS.indexOf(hours.value.leave));
  };

  /** What could go on the free parts of each day; nothing already planned or turned down. */
  const suggestions = (no: ReadonlySet<string>) => {
    const free = pool.filter((i) => !planned.has(i.name) && !no.has(i.name) && !went.value.includes(i.name));
    const liked = (i: Item) => Number(route.value.includes(i.name));
    return suggest<Item>([...free].sort((a, b) => liked(b) - liked(a)), days);
  };

  /** Kept and not yet on a day. */
  const waiting = route.value.flatMap((n) => (planned.has(n) || went.value.includes(n) ? [] : (things.get(n) ?? [])));

  const mark = (name: string, gone: boolean) => setWent(gone ? [...went.value.filter((n) => n !== name), name] : went.value.filter((n) => n !== name));

  return { week, pool, things, days, current, stopsOn, planned, there, suggestions, waiting, weatherOn, mark };
}
