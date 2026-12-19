import { assets } from '@/config/assets';
import { lodging, type RoomId } from '@/config/lodging';
import { lodgingText } from '@/config/strings/lodging';
import { clampGuests, formatUsd, nightlyCents, nightsBetween } from '@/core/lodging/quote';
import { Title } from '@/shared/brand/Chrome';
import { change, stay } from './state';

const T = lodgingText.booking;
const usd = (cents: number) => formatUsd(cents, lodging.currency);
const value = (e: Event) => (e.currentTarget as HTMLInputElement).value;

export function Booking() {
  const s = stay.value;
  const room = lodging.rooms.find((r) => r.id === s.room)!;
  const name = lodgingText.rooms.items[s.room].short;
  const guests = clampGuests(room, s.guests);
  const nights = nightsBetween(s.arrival, s.departure);
  const nightly = nightlyCents(room, guests, s.student, lodging.studentDiscountPercent);

  const rows: [string, string][] = [
    [T.room, name],
    [T.guests, T.persons(guests)],
    [T.nightly, usd(nightly)],
    [T.nights, String(nights)],
  ];
  // the request travels in the link: nothing is stored or sent from here
  const text = [
    T.greeting,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    `${T.arrival}: ${s.arrival}`,
    `${T.departure}: ${s.departure}`,
    `${T.total}: ${usd(nightly * nights)}`,
    s.name && `${T.name}: ${s.name}`,
    s.student && `${T.student}: ${T.yes}`,
    s.message,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <section class="hm-section hm-section--light" id="reserva">
      <div class="hm-wrap">
        <p class="hm-kicker">{T.kicker}</p>
        <h2 class="hm-title hm-title--stack">
          <Title a={T.title} b={T.accent} />
        </h2>
        <p class="hm-text lg-narrow">{T.text}</p>
        <div class="lg-booking">
          <form class="lg-form" onSubmit={(e) => e.preventDefault()}>
            <fieldset>
              <legend>{T.roomType}</legend>
              {lodging.rooms.map((r) => (
                <label class="lg-option" key={r.id}>
                  <input type="radio" name="room" value={r.id} checked={r.id === s.room} onChange={(e) => change({ room: value(e) as RoomId })} />
                  <span>{lodgingText.rooms.items[r.id].short}</span>
                  <strong>{usd(r.rates[0])}</strong>
                </label>
              ))}
            </fieldset>
            <label class="lg-field">
              <span>{T.arrival}</span>
              <input type="date" value={s.arrival} onInput={(e) => change({ arrival: value(e) })} />
            </label>
            <label class="lg-field">
              <span>{T.departure}</span>
              <input type="date" value={s.departure} min={s.arrival} onInput={(e) => change({ departure: value(e) })} />
            </label>
            <label class="lg-field">
              <span>{T.guests}</span>
              <input type="number" min="1" max={room.maxGuests} value={guests} onInput={(e) => change({ guests: Number(value(e)) })} />
            </label>
            <label class="lg-field">
              <span>{T.name}</span>
              <input type="text" autocomplete="name" maxLength={60} placeholder={T.namePlaceholder} value={s.name} onInput={(e) => change({ name: value(e) })} />
            </label>
            <label class="lg-check">
              <input type="checkbox" checked={s.student} onChange={(e) => change({ student: (e.currentTarget as HTMLInputElement).checked })} />
              <span>{T.student}</span>
              <em>
                {lodging.studentDiscountPercent}% {T.studentBadge}
              </em>
            </label>
            <label class="lg-field lg-field--full">
              <span>{T.message}</span>
              <textarea rows={2} maxLength={300} placeholder={T.messagePlaceholder} value={s.message} onInput={(e) => change({ message: value(e) })} />
            </label>
          </form>
          <aside class="lg-summary">
            <h3>{T.summary}</h3>
            <img src={assets.lodging[room.photo]} alt={name} loading="lazy" />
            <dl>
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              <div class="lg-summary__total">
                <dt>{T.total}</dt>
                <dd>{usd(nightly * nights)}</dd>
              </div>
            </dl>
            <p class="lg-summary__note">{T.note}</p>
            <a class="hm-btn hm-btn--brand" href={`${lodging.whatsappUrl}${lodging.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
              {T.send}
            </a>
            <small>{T.after}</small>
          </aside>
        </div>
      </div>
    </section>
  );
}
