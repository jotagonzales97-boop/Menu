import { useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { places } from '@/config/explore';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { trail } from '@/core/home/trail';
import { Title } from '@/shared/brand/Chrome';
import { route, setRoute } from '@/shared/listings/route';
import { guidePlaces, mapUrl } from '@/shared/listings/show';
import { useSeen } from './useSeen';

/**
 * One bound of the mascot, going down, as a real chinchilla leaves it: the two small front paws land first, one after
 * the other, and the long hind feet come down side by side ahead of them. Cut in rhombuses, like her drawing.
 */
const Bound = () => (
  <svg viewBox="-26 -38 52 76" aria-hidden="true">
    <defs>
      <path id="paw-hind" fill-rule="evenodd" d="M0-17 8-5 5 4H-5L-8-5ZM0-10 3.5-4 0 2-3.5-4ZM-7.5 4-3.5 10-7.5 17-11.5 10ZM0 7 4 13.5 0 21-4 13.5ZM7.5 4 11.5 10 7.5 17 3.5 10Z" />
      <path id="paw-front" d="M0-7 6-1 0 4-6-1ZM-6 2-3 6-6 11-9 6ZM0 5 3 9.5 0 15-3 9.5ZM6 2 9 6 6 11 3 6Z" />
    </defs>
    <use href="#paw-front" x="-8" y="-29" />
    <use href="#paw-front" x="8" y="-17" />
    <use href="#paw-hind" transform="translate(-13 15) rotate(6)" />
    <use href="#paw-hind" transform="translate(13 17) rotate(-6)" />
  </svg>
);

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
              <img src={assets.day[stop.photo]} alt="" loading="lazy" />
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
          <a class="hm-btn hm-btn--ghost" href="/guide/alma">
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
