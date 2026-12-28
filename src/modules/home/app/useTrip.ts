import { useEffect, useMemo, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { ofDay, type Planned } from '@/core/listings/itinerary';
import { suggest } from '@/core/listings/suggest';
import { rainy, type DayWeather } from '@/core/weather/forecast';
import { plan as saved, route, setPlan, setWent, stayDays, went } from '@/shared/listings/route';
import { everything, rankingOf, type Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';

export type Stop = Planned & { item: Item };

/**
 * The days of the visit and what stands on each: a suggestion (from the ranking, minding hours, closed days, feasts and
 * rain) until the visitor changes something; from then on it is theirs.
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
  const ideas = (from: readonly Item[]): Planned[] => suggest<Item>(from, days).flatMap((d) => d.stops.map((s) => ({ name: s.item.name, day: d.day, slot: s.slot })));

  const mine = !!saved.value?.some((p) => week.includes(p.day) && things.has(p.name));
  const current: Planned[] = mine ? saved.value! : ideas(pool);
  const stopsOn = (day: string): Stop[] =>
    ofDay(current, day).flatMap((p) => {
      const item = things.get(p.name);
      return item ? [{ ...p, item }] : [];
    });
  /** Kept and not yet on a day. */
  const planned = new Set(current.filter((p) => week.includes(p.day)).map((p) => p.name));
  const waiting = route.value.flatMap((n) => (planned.has(n) || went.value.includes(n) ? [] : (things.get(n) ?? [])));

  /** Said to have gone, or not: from then on the days are kept as they are. */
  const mark = (name: string, gone: boolean) => {
    if (!mine) setPlan(current);
    setWent(gone ? [...went.value.filter((n) => n !== name), name] : went.value.filter((n) => n !== name));
  };

  return { week, pool, things, days, ideas, mine, current, stopsOn, waiting, weatherOn, mark };
}
