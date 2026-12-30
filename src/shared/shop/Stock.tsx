import { useState } from 'preact/hooks';
import { catalogue } from '@/config/shop';
import { listingsText } from '@/config/strings/listings';
import { shopText } from '@/config/strings/shop';
import { formatUsd } from '@/core/lodging/quote';
import { cancel, count, edit, free, sell, type Office, type OfficeState, type Sale } from '@/core/office/office';
import './stock.css';

const T = listingsText.office;
const money = (cents: number) => formatUsd(cents, shopText.currency);
const nameOf = (id: string) => shopText.products[id as keyof typeof shopText.products]?.[0] ?? id;

/**
 * The counter: what was put aside, how many there are of each thing and what was sold today. Whoever runs the team
 * (`boss`) also sets prices, sizes and what is shown in the catalogue.
 */
export function Stock({ office, today, by, boss = false }: { office: Office; today: string; by: string; boss?: boolean }) {
  const [state, setState] = useState<OfficeState>(() => office.read());
  const [note, setNote] = useState('');
  /** Always over what is stored now: the catalogue may have added something meanwhile. */
  const apply = (change: (s: OfficeState) => OfficeState | null) => {
    const next = change(office.read());
    setNote(next ? '' : T.short);
    if (!next) return;
    office.write(next);
    setState(next);
  };
  const sale = (product: string, size: string, qty: number): Omit<Sale, 'cents'> => ({ id: crypto.randomUUID(), product, size, qty, at: today, by });
  const held = state.reservations.filter((r) => r.status === 'waiting');
  const sold = state.sales.filter((s) => s.at === today);

  return (
    <div class="st">
      <dl class="st-totals">
        {[
          [T.held, held.length],
          [T.soldToday, sold.reduce((n, s) => n + s.qty, 0)],
          [T.cashToday, money(sold.reduce((n, s) => n + s.cents, 0))],
        ].map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      {note && (
        <p class="st-note" role="alert">
          {note}
        </p>
      )}

      <section>
        <h2>{T.reservations}</h2>
        {!held.length && <p>{T.noReservations}</p>}
        <ul class="st-held">
          {held.map((r) => (
            <li key={r.id}>
              <span>
                <strong>
                  {nameOf(r.product)} {r.size}
                </strong>
                <small>
                  {r.name} · <a href={`tel:${r.phone}`}>{r.phone}</a> · {r.at}
                </small>
              </span>
              <button type="button" class="st-main" onClick={() => apply((s) => sell(s, sale(r.product, r.size, r.qty), r.id))}>
                {T.deliver}
              </button>
              <button type="button" onClick={() => apply((s) => cancel(s, r.id))}>
                {T.cancel}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{T.stock}</h2>
        <ul class="st-things">
          {state.products.map((p) => (
            <li key={p.id}>
              <header>
                <img src={catalogue.find((c) => c.id === p.id)!.photos[0]} alt="" />
                <strong>{nameOf(p.id)}</strong>
                {boss ? (
                  <label>
                    {T.price}
                    <input type="number" min="0" step="1" inputMode="decimal" value={p.price ? p.price / 100 : ''} placeholder={T.noPrice} onChange={(e) => {
                      const value = Math.max(0, Math.round(Number(e.currentTarget.value) * 100) || 0);
                      apply((s) => edit(s, p.id, { price: value }));
                    }} />
                  </label>
                ) : (
                  <span>{p.price ? money(p.price) : T.noPrice}</span>
                )}
              </header>
              {p.sizes.map((size) => (
                <div key={size} class="st-row">
                  <b>{size || T.one}</b>
                  <button type="button" aria-label={T.less} onClick={() => apply((s) => count(s, p.id, size, (p.stock[size] ?? 0) - 1))}>
                    −
                  </button>
                  <input type="number" min="0" inputMode="numeric" aria-label={T.count(nameOf(p.id), size)} value={p.counted ? (p.stock[size] ?? 0) : ''} placeholder="?" onChange={(e) => {
                    const value = Number(e.currentTarget.value) || 0;
                    apply((s) => count(s, p.id, size, value));
                  }} />
                  <button type="button" aria-label={T.more} onClick={() => apply((s) => count(s, p.id, size, (p.stock[size] ?? 0) + 1))}>
                    +
                  </button>
                  <small>{p.counted ? T.free(free(state, p.id, size)!) : T.uncounted}</small>
                  <button type="button" class="st-main" onClick={() => apply((s) => sell(s, sale(p.id, size, 1)))}>
                    {T.sellOne}
                  </button>
                </div>
              ))}
              {boss && (
                <footer>
                  <label>
                    {T.sizes}
                    <input type="text" value={p.sizes.join(', ')} onChange={(e) => {
                      const sizes = e.currentTarget.value.split(',').map((z) => z.trim()).filter(Boolean);
                      apply((s) => edit(s, p.id, { sizes: sizes.length ? sizes : [''] }));
                    }} />
                  </label>
                  <label class="st-check">
                    <input type="checkbox" checked={p.shown} onChange={(e) => {
                      const shown = e.currentTarget.checked;
                      apply((s) => edit(s, p.id, { shown }));
                    }} />
                    {T.shown}
                  </label>
                </footer>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{T.sales}</h2>
        {!sold.length && <p>{T.noSales}</p>}
        <ul class="st-sales">
          {sold.map((s) => (
            <li key={s.id}>
              <span>
                {s.qty} × {nameOf(s.product)} {s.size}
              </span>
              <small>{s.by}</small>
              <b>{s.cents ? money(s.cents) : T.noPrice}</b>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
