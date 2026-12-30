import { useState } from 'preact/hooks';
import { catalogue } from '@/config/shop';
import { listingsText } from '@/config/strings/listings';
import { shopText } from '@/config/strings/shop';
import { formatUsd } from '@/core/lodging/quote';
import { cancel, count, edit, free, sell, type Office, type OfficeState, type Product } from '@/core/office/office';
import { Icon } from '@/shared/listings/Icon';
import './counter.css';

const T = listingsText.office;
export const money = (cents: number) => formatUsd(cents, shopText.currency);
export const nameOf = (id: string) => shopText.products[id as keyof typeof shopText.products]?.[0] ?? id;
export const photoOf = (id: string) => catalogue.find((c) => c.id === id)?.photos[0];
const priceOf = (p: Product) => (p.price ? money(p.price) : T.noPrice);

export type Counter = ReturnType<typeof useCounter>;

/** The counter's state and what can be done with it, always over what is stored now. */
export function useCounter(office: Office, today: string, by: string) {
  const [state, setState] = useState<OfficeState>(() => office.read());
  const [note, setNote] = useState('');
  const apply = (change: (s: OfficeState) => OfficeState | null, done = '') => {
    const next = change(office.read());
    setNote(next ? done : T.short);
    if (!next) return false;
    office.write(next);
    setState(next);
    return true;
  };
  return {
    state,
    note,
    apply,
    held: state.reservations.filter((r) => r.status === 'waiting'),
    sold: state.sales.filter((s) => s.at === today),
    sale: (product: string, size: string, qty: number, reservation = '') => apply((s) => sell(s, { id: crypto.randomUUID(), product, size, qty, at: today, by }, reservation), T.done(nameOf(product))),
  };
}

export const Note = ({ counter }: { counter: Counter }) =>
  counter.note ? (
    <p class="ct-note" role="status" key={counter.note}>
      {counter.note}
    </p>
  ) : null;

/** What was put aside, one card per person. */
export function Held({ counter }: { counter: Counter }) {
  const people = [...new Set(counter.held.map((r) => `${r.name}|${r.phone}`))].map((key) => counter.held.filter((r) => `${r.name}|${r.phone}` === key));
  if (!people.length) return <p class="ct-empty">{T.noReservations}</p>;
  return (
    <ul class="ct-list">
      {people.map((lines) => (
        <li key={lines[0]!.id} class="ct-card">
          <header>
            <span>
              <strong>{lines[0]!.name}</strong>
              <small>{lines[0]!.at}</small>
            </span>
            <a class="pn-btn" href={`tel:${lines[0]!.phone}`}>
              {T.call}
            </a>
          </header>
          {lines.map((r) => (
            <div key={r.id} class="ct-line">
              <img src={photoOf(r.product)} alt="" />
              <span>
                {r.qty} × {nameOf(r.product)} {r.size}
              </span>
              <button type="button" class="pn-btn pn-btn--red" onClick={() => counter.sale(r.product, r.size, r.qty, r.id)}>
                {T.deliver}
              </button>
              <button type="button" class="pn-btn" onClick={() => counter.apply((s) => cancel(s, r.id))}>
                {T.cancel}
              </button>
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}

export function Sales({ counter }: { counter: Counter }) {
  if (!counter.sold.length) return <p class="ct-empty">{T.noSales}</p>;
  return (
    <ul class="ct-list">
      {counter.sold.map((s) => (
        <li key={s.id} class="ct-card ct-line">
          <img src={photoOf(s.product)} alt="" />
          <span>
            <strong>
              {s.qty} × {nameOf(s.product)} {s.size}
            </strong>
            <small>{s.by}</small>
          </span>
          <b>{s.cents ? money(s.cents) : T.noPrice}</b>
        </li>
      ))}
    </ul>
  );
}

/** How many there are of each thing, one row that opens per thing. `boss` also sets price, sizes and what is shown. */
export function Inventory({ counter, boss = false }: { counter: Counter; boss?: boolean }) {
  const { state, apply } = counter;
  return (
    <div class="ct-list">
      {state.products.map((p) => {
        const units = Object.values(p.stock).reduce((a, b) => a + b, 0);
        return (
          <details key={p.id} class="pn-fold">
            <summary>
              <img src={photoOf(p.id)} alt="" />
              <span>
                <strong>{nameOf(p.id)}</strong>
                <small>
                  {priceOf(p)} · {p.counted ? T.units(units) : T.uncounted}
                  {!p.shown && ` · ${T.hidden}`}
                </small>
              </span>
              <Icon id="down" />
            </summary>
            <div class="pn-fold__in">
              {p.sizes.map((size) => (
                <div key={size} class="ct-count">
                  <b>{size || T.one}</b>
                  <button type="button" class="pn-btn" aria-label={T.less} onClick={() => apply((s) => count(s, p.id, size, (p.stock[size] ?? 0) - 1))}>
                    {'\u2212'}
                  </button>
                  <input type="number" min="0" inputMode="numeric" aria-label={T.count(nameOf(p.id), size)} value={p.counted ? (p.stock[size] ?? 0) : ''} placeholder="?" onChange={(e) => {
                    const value = Number(e.currentTarget.value) || 0;
                    apply((s) => count(s, p.id, size, value));
                  }} />
                  <button type="button" class="pn-btn" aria-label={T.more} onClick={() => apply((s) => count(s, p.id, size, (p.stock[size] ?? 0) + 1))}>
                    +
                  </button>
                  <small>{p.counted ? T.free(free(state, p.id, size)!) : ''}</small>
                </div>
              ))}
              {boss && (
                <>
                  <label class="ct-field">
                    {T.price}
                    <input type="number" min="0" inputMode="decimal" value={p.price ? p.price / 100 : ''} placeholder={T.noPrice} onChange={(e) => {
                      const value = Math.max(0, Math.round(Number(e.currentTarget.value) * 100) || 0);
                      apply((s) => edit(s, p.id, { price: value }), T.saved);
                    }} />
                  </label>
                  <label class="ct-field">
                    {T.sizes}
                    <input type="text" value={p.sizes.join(', ')} onChange={(e) => {
                      const sizes = e.currentTarget.value.split(',').map((z) => z.trim()).filter(Boolean);
                      apply((s) => edit(s, p.id, { sizes: sizes.length ? sizes : [''] }), T.saved);
                    }} />
                  </label>
                  <label class="pn-switch">
                    {T.shown}
                    <input type="checkbox" checked={p.shown} onChange={(e) => {
                      const shown = e.currentTarget.checked;
                      apply((s) => edit(s, p.id, { shown }), T.saved);
                    }} />
                  </label>
                </>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
