import { useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { site as T } from '@/config/strings/site';
import { Title } from '@/shared/brand/Chrome';
import { useSeen } from './useSeen';

/** One print of the mascot's paw: a pad and three toes, cut like the rest of her drawing. */
const Paw = () => (
  <svg viewBox="0 0 24 28" aria-hidden="true">
    <path d="M12 12l7 7-7 8-7-8zM4 6l3 4-3 4-3-4zM12 0l3 4.5-3 4.5-3-4.5zM20 6l3 4-3 4-3-4z" fill="currentColor" />
  </svg>
);

/** A day in the city, from morning to night: her prints lead from one stop to the next and the page darkens on the way. */
export function Day() {
  const s = T.day;
  const [at, setAt] = useState(0);
  const day = s.days[at]!;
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
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <Paw key={n} />
              ))}
            </div>
            <div class="hm-stop__words">
              <p class="hm-kicker">{s.moments[i]}</p>
              <h3>{stop.name}</h3>
              <p>{stop.text}</p>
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
        </div>
      </div>
    </section>
  );
}
