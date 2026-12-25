import { useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { places } from '@/config/explore';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { trail } from '@/core/home/trail';
import { Bound } from '@/shared/brand/Bound';
import { Title } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { route, setRoute } from '@/shared/listings/route';
import { guidePlaces, mapUrl } from '@/shared/listings/show';
import { useSeen } from './useSeen';

const prints = trail(home.trail);

/** A day in the city, from morning to night: her prints lead from one stop to the next and the page darkens on the way. */
export function Day() {
  const s = T.day;
  const [at, setAt] = useState(0);
  const day = s.days[at]!;
  /** Those of the day that are on the map, by the name they have in the guide. */
  const stops = day.stops.flatMap((stop) => guidePlaces.find((p) => p.id === stop.photo)?.name ?? []);
  const ref = useSeen<HTMLOListElement>({ key: at });
  return (
    <section class="hm-day" id="dia">
      <header class="hm-wrap hm-center hm-day__head">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title">
          <Title a={s.title} b={s.accent} />
        </h2>
        <p class="hm-text">{s.text}</p>
        <div class="hm-day__pick" role="group" aria-label={s.pick}>
          {s.days.map((d, i) => (
            <button key={d.name} type="button" class={`hm-day__tab${i === at ? ' is-on' : ''}`} aria-pressed={i === at} onClick={() => setAt(i)}>
              <strong>{d.name}</strong>
              <span>{d.theme}</span>
            </button>
          ))}
        </div>
      </header>
      <ol class="hm-day__stops" key={at} ref={ref}>
        {day.stops.map((stop, i) => (
          <li key={stop.name} class="hm-stop" data-seen>
            <div class="hm-stop__photo">
              <Portal {...home.day[i % home.day.length]!} lazy>
                <img src={assets.day[stop.photo]} alt="" loading="lazy" />
              </Portal>
            </div>
            <div class="hm-stop__trail" aria-hidden="true">
              {prints.map((p, n) => (
                <i key={n} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--scene-x': p.x, rotate: `${p.turn}deg`, '--scene-step': n }}>
                  <Bound />
                </i>
              ))}
            </div>
            <div class="hm-stop__words">
              <p class="hm-kicker">{s.moments[i]}</p>
              <h3>{stop.name}</h3>
              <p>{stop.text}</p>
              <Way photo={stop.photo} />
            </div>
          </li>
        ))}
      </ol>
      <div class="hm-day__more">
        <div class="hm-wrap">
          <p>{s.more}</p>
          <a class="hm-btn hm-btn--ghost" href="/explore/trip">
            {s.link}
          </a>
          <Keep names={stops} />
        </div>
      </div>
    </section>
  );
}

/** From a stop to the map; from a dish to the food of the guide. */
function Way({ photo }: { photo: string }) {
  const place = places[photo];
  return place ? (
    <a href={mapUrl(place.query)} target="_blank" rel="noopener">
      {T.day.map}
    </a>
  ) : (
    <a href="/guide/cocina">{T.day.food}</a>
  );
}

/** Puts the whole day in the visitor's route. */
function Keep({ names }: { names: string[] }) {
  return names.every((n) => route.value.includes(n)) ? (
    <a class="hm-btn hm-btn--brand" href="/explore">
      {T.day.kept}
    </a>
  ) : (
    <button type="button" class="hm-btn hm-btn--brand" onClick={() => setRoute([...new Set([...route.value, ...names])])}>
      {T.day.keep}
    </button>
  );
}
