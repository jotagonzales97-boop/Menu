import { assets } from '@/config/assets';
import { lodging, type RoomId } from '@/config/lodging';
import { lodgingText as T } from '@/config/strings/lodging';
import { discounted, formatUsd } from '@/core/lodging/quote';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Booking } from './Booking';
import { Icon } from './Icon';
import { change, stay } from './state';
import './lodging.css';

const usd = (cents: number) => formatUsd(cents, lodging.currency);
const value = (e: Event) => (e.currentTarget as HTMLInputElement).value;
const goBook = () => document.getElementById('reserva')?.scrollIntoView({ behavior: 'smooth' });
const book = (room: RoomId) => {
  change({ room });
  goBook();
};

function Hero() {
  const s = stay.value;
  return (
    <>
      <section class="lg-hero">
        <img src={assets.lodging.hero} alt="" />
        <div class="hm-wrap">
          <p class="hm-kicker">{T.hero.kicker}</p>
          <h1>
            {T.hero.title}
            <em>{T.hero.accent}</em>
          </h1>
          <p class="lg-hero__lead">{T.hero.lead}</p>
        </div>
      </section>
      <form
        class="hm-wrap lg-search"
        onSubmit={(e) => {
          e.preventDefault();
          goBook();
        }}
      >
        <label class="lg-field">
          <span>{T.search.arrival}</span>
          <input type="date" value={s.arrival} onInput={(e) => change({ arrival: value(e) })} />
        </label>
        <label class="lg-field">
          <span>{T.search.departure}</span>
          <input type="date" value={s.departure} min={s.arrival} onInput={(e) => change({ departure: value(e) })} />
        </label>
        <label class="lg-field">
          <span>{T.search.guests}</span>
          <input type="number" min="1" max="6" value={s.guests} onInput={(e) => change({ guests: Number(value(e)) })} />
        </label>
        <button type="submit" class="hm-btn hm-btn--brand">
          {T.search.submit}
        </button>
      </form>
    </>
  );
}

function Comfort() {
  const c = T.comfort;
  return (
    <section class="lg-comfort">
      <div class="lg-comfort__text">
        <p class="hm-kicker">{c.kicker}</p>
        <h2 class="hm-title hm-title--stack">
          <Title a={c.title} b={c.accent} />
        </h2>
        {c.text.map((p) => (
          <p class="hm-text" key={p}>
            {p}
          </p>
        ))}
        <ul class="lg-chips">
          {c.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <figure class="lg-comfort__photo">
        <img src={assets.lodging.sign} alt={c.photo} loading="lazy" />
        <figcaption>
          <small>{c.addressLabel}</small>
          {c.address}
        </figcaption>
      </figure>
    </section>
  );
}

/** The line under the tags: the rates by guests, or what a student pays. */
function rateLine(room: (typeof lodging.rooms)[number]): string {
  const r = T.rooms;
  if (room.studentRate) {
    const percent = lodging.studentDiscountPercent;
    return `${r.student} (${percent}%): ${usd(discounted(room.rates[0], percent))} ${room.perPerson ? r.bedNight : r.night}`;
  }
  const [one, two] = room.rates as readonly number[];
  return `${r.rate} ${usd(one!)} ${r.forOne} · ${usd(two!)} ${r.forTwo}`;
}

function Rooms() {
  const r = T.rooms;
  return (
    <section class="hm-section hm-section--light" id="habitaciones">
      <div class="hm-wrap">
        <p class="hm-kicker">{r.kicker}</p>
        <h2 class="hm-title hm-title--stack">
          <Title a={r.title} b={r.accent} />
        </h2>
        <p class="hm-text lg-narrow">{r.text}</p>
        {lodging.rooms.map((room) => {
          const info = r.items[room.id];
          return (
            <article class={`lg-room${room.dark ? ' lg-room--dark' : ''}`} key={room.id}>
              <figure>
                <img src={assets.lodging[room.photo]} alt={info.name} loading="lazy" />
                {info.badge && <span>{info.badge}</span>}
                <figcaption>
                  <strong>{usd(room.rates[0])}</strong>
                  <small>{room.perPerson ? r.bedNight : r.night}</small>
                </figcaption>
              </figure>
              <div>
                <h3>{info.name}</h3>
                <p>{info.text}</p>
                <ul class="lg-chips">
                  {info.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p class="lg-room__rate">{rateLine(room)}</p>
                <button type="button" class="hm-btn hm-btn--brand" onClick={() => book(room.id)}>
                  {r.book}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Perks() {
  const p = T.perks;
  return (
    <section class="hm-section hm-section--dark">
      <div class="hm-wrap">
        <p class="hm-kicker">{p.kicker}</p>
        <h2 class="hm-title hm-title--stack">
          <Title a={p.title} b={p.accent} />
        </h2>
        <ul class="lg-perks">
          {p.items.map((i) => (
            <li key={i.name}>
              <span>
                <Icon name={i.icon} />
              </span>
              <h3>{i.name}</h3>
              <p>{i.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Gallery() {
  const g = T.gallery;
  return (
    <>
      <section class="hm-section hm-section--light">
        <div class="hm-wrap">
          <p class="hm-kicker">{g.kicker}</p>
          <h2 class="hm-title hm-title--stack">
            <Title a={g.title} b={g.accent} />
          </h2>
          <div class="lg-gallery">
            {g.items.map((i) => (
              <figure class={`lg-gallery__${i.photo}`} key={i.photo}>
                <img src={assets.lodging[i.photo]} alt={i.label} loading="lazy" />
                <figcaption>{i.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section class="lg-cross">
        <div class="hm-wrap">
          {T.cross.map((c) => (
            <article class={`lg-cross--${c.tone}`} key={c.tone}>
              <img src={assets.lodging[c.photo]} alt="" loading="lazy" />
              <div>
                <p class="hm-kicker">{c.kicker}</p>
                <h3>
                  {c.title} <em>{c.accent}</em>
                </h3>
                <p>{c.text}</p>
              </div>
              <a class="hm-btn hm-btn--ghost" href={c.href}>
                {c.link}
              </a>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function Policies() {
  const p = T.policies;
  return (
    <section class="hm-section lg-policies">
      <div class="hm-wrap">
        <h2 class="hm-title">{p.title}</h2>
        <ol>
          {p.items.map((i) => (
            <li key={i.kicker}>
              <span>
                <Icon name={i.icon} />
              </span>
              <small>{i.kicker}</small>
              <strong>{i.value}</strong>
              <p>{i.text}</p>
            </li>
          ))}
        </ol>
        <div class="lg-cancel">
          <p class="hm-kicker">{p.cancelKicker}</p>
          <p>{p.cancel}</p>
        </div>
      </div>
    </section>
  );
}

function Cta() {
  const c = T.cta;
  return (
    <section class="lg-cta">
      <img src={assets.lodging.terrace} alt="" loading="lazy" />
      <div class="hm-wrap">
        <h2 class="hm-title">{c.title}</h2>
        <p>{c.text}</p>
        <div class="hm-actions">
          <button type="button" class="hm-btn hm-btn--brand" onClick={goBook}>
            {c.book}
          </button>
          <a class="hm-btn hm-btn--ghost" href="#contacto">
            {c.contact}
          </a>
        </div>
      </div>
    </section>
  );
}

/** Lodging page: the current site's lodging page rebuilt (rooms, house, booking request by WhatsApp, rules). */
export function LodgingModule() {
  usePageTitle(T.title);
  return (
    <div class="hm lg">
      <Header current="/lodging" />
      <main>
        <Hero />
        <Comfort />
        <Rooms />
        <Perks />
        <Gallery />
        <Booking />
        <Policies />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
