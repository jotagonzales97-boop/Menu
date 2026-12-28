import { useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import { drop, freeSlot, ofDay, put } from '@/core/listings/itinerary';
import { weekday } from '@/core/listings/week';
import { Icon } from '@/shared/listings/Icon';
import { route, setPlan, setRoute, went } from '@/shared/listings/route';
import type { Stop, useTrip } from './useTrip';

const t = T.went;
export const shortDay = (day: string) => `${T.week.short[weekday(day)]} ${Number(day.slice(8))}`;

/** "Did you go?" for a day that has come: yes, or no and what to do with it. */
export function Went({ stop, trip }: { stop: Stop; trip: ReturnType<typeof useTrip> }) {
  const [missed, setMissed] = useState(false);
  if (went.value.includes(stop.name)) {
    return (
      <p class="wt wt--done">
        <Icon id="check" /> {t.done}
        <button type="button" onClick={() => trip.mark(stop.name, false)}>
          {t.undo}
        </button>
      </p>
    );
  }
  // the next day of the visit with the least on it
  const later = trip.week.filter((d) => d > stop.day);
  const next = later.length ? later.reduce((a, b) => (ofDay(trip.current, b).length < ofDay(trip.current, a).length ? b : a)) : '';
  const keep = () => !stop.own && !route.value.includes(stop.name) && setRoute([...route.value, stop.name]);
  return (
    <div class="wt">
      <div role="group" aria-label={t.ask}>
        <button type="button" onClick={() => trip.mark(stop.name, true)}>
          <Icon id="check" /> {t.yes}
        </button>
        <button type="button" aria-expanded={missed} onClick={() => setMissed(!missed)}>
          {t.no}
        </button>
      </div>
      {missed && (
        <div>
          {next && !stop.item?.day && (
            <button type="button" onClick={() => (keep(), setPlan(put(trip.current, stop.name, next, stop.item ? freeSlot(stop.item, ofDay(trip.current, next)) : stop.slot)))}>
              {t.move(shortDay(next))}
            </button>
          )}
          {!stop.item?.day && !stop.own && (
            <button type="button" onClick={() => (keep(), setPlan(drop(trip.current, stop.name)))}>
              {t.later}
            </button>
          )}
          <button type="button" onClick={() => (setRoute(route.value.filter((n) => n !== stop.name)), setPlan(drop(trip.current, stop.name)))}>
            {t.drop}
          </button>
        </div>
      )}
    </div>
  );
}
