import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { catalogue } from '@/config/shop';
import { shopText as T } from '@/config/strings/shop';
import { cityNow } from '@/core/events/calendar';
import { reserveAll, type OfficeState } from '@/core/office/office';
import { lockPage } from '@/shared/brand/lock';
import { Sheet } from '@/shared/listings/Card';
import { cart, put, setCart } from './basket';
import { price } from './price';

const nameOf = (id: string) => T.products[id as keyof typeof T.products]?.[0] ?? id;

/** The cart: what was picked, and name and phone to hold it all at once. */
export function Cart({ state, onState, onClose }: { state: OfficeState; onState: (s: OfficeState) => void; onClose: () => void }) {
  const [who, setWho] = useState({ name: '', phone: '' });
  const [wrong, setWrong] = useState('');
  const [done, setDone] = useState(false);
  const lines = cart.value;
  const costs = lines.map((l) => (state.products.find((p) => p.id === l.product)?.price ?? 0) * l.qty);

  // the page behind stays where it was, also under a finger
  useEffect(lockPage, []);

  const send = (e: Event) => {
    e.preventDefault();
    if (!who.name.trim() || who.phone.replace(/\D/g, '').length < 8) return setWrong(T.missing);
    const at = cityNow(Date.now(), CITY_UTC_OFFSET).today;
    // read again: somebody may have taken something meanwhile
    const result = reserveAll(services.office.read(), lines, { name: who.name.trim(), phone: who.phone, at }, () => crypto.randomUUID());
    if ('short' in result) return setWrong(T.short(nameOf(result.short.product)));
    services.office.write(result.state);
    onState(result.state);
    setCart([]);
    setDone(true);
  };
  const type = (key: 'name' | 'phone') => (e: { currentTarget: HTMLInputElement }) => {
    const value = e.currentTarget.value;
    // both fields may be filled in the same instant (autofill)
    setWho((w) => ({ ...w, [key]: value }));
  };

  return (
    <Sheet label={T.cartTitle} onClose={onClose} cls="sh-cart">
      <div class="sh-cart__in">
        <h2>{T.cartTitle}</h2>
        {done ? (
          <div class="sh-done" role="status">
            <strong>{T.cartDone}</strong>
            <span>{T.doneText}</span>
          </div>
        ) : !lines.length ? (
          <p>{T.cartEmpty}</p>
        ) : (
          <>
            <ul>
              {lines.map((l, i) => (
                <li key={`${l.product}-${l.size}`}>
                  <img src={catalogue.find((c) => c.id === l.product)?.photos[0]} alt="" />
                  <span>
                    <strong>
                      {nameOf(l.product)} {l.size}
                    </strong>
                    <small>{price(costs[i]!)}</small>
                  </span>
                  <span class="sh-cart__qty">
                    <button type="button" aria-label={l.qty > 1 ? T.less : T.remove} onClick={() => put(l.product, l.size, -1)}>
                      {'\u2212'}
                    </button>
                    <b>{l.qty}</b>
                    <button type="button" aria-label={T.plus} onClick={() => put(l.product, l.size)}>
                      +
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            {costs.every(Boolean) && (
              <p class="sh-cart__total">
                {T.total} <strong>{price(costs.reduce((a, b) => a + b, 0))}</strong>
              </p>
            )}
            <form class="sh-form" noValidate onSubmit={send}>
              <label>
                {T.name}
                <input type="text" autocomplete="name" maxLength={60} value={who.name} onInput={type('name')} />
              </label>
              <label>
                {T.phone}
                <input type="tel" autocomplete="tel" maxLength={20} value={who.phone} onInput={type('phone')} />
              </label>
              {wrong && (
                <p role="alert" class="sh-wrong">
                  {wrong}
                </p>
              )}
              <button type="submit" class="hm-btn hm-btn--brand">
                {T.checkout}
              </button>
              <small>{T.test}</small>
            </form>
          </>
        )}
      </div>
    </Sheet>
  );
}
