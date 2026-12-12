import { productImage } from '@/config/assets';
import { S } from '@/config/strings';
import { money as formatMoney } from '@/shared/money';
import { MAX_QTY, orderCount, orderTotal, recommend } from '@/core/menu/order';
import type { OrderSummary } from './menuSheet';

/**
 * "Tu pedido": a drawer that rises from the bottom. It scrolls, lists what was picked with + / -,
 * offers recommended products that add with one tap, and holds the total and the Pay button.
 */
export function Cart({ summary, onChange, onPay, onClose }: { summary: OrderSummary; onChange: (id: string, delta: number) => void; onPay: () => void; onClose: () => void }) {
  const { menu, order } = summary;
  if (!menu) return null;
  const money = (cents: number): string => formatMoney(cents, menu.currency);
  const lines = menu.products.filter((p) => order.has(p.id));
  const offers = recommend(menu, order, 6);
  const count = orderCount(order);

  return (
    <section class="cart" role="dialog" aria-label={S.stage.cart.title}>
      <header class="cart__head">
        <h2 class="cart__title">{S.stage.cart.title}</h2>
        <button type="button" class="cart__close" onClick={onClose}>
          {S.stage.cart.keepLooking}
        </button>
      </header>

      <div class="cart__body">
        {lines.length === 0 ? (
          <p class="cart__empty">{S.stage.cart.empty}</p>
        ) : (
          <ul class="cart__lines">
            {lines.map((p) => (
              <li key={p.id} class="cart__line">
                <img class="cart__thumb" src={productImage(p.image)} alt="" />
                <div class="cart__info">
                  <span class="cart__name">{p.name}</span>
                  <span class="cart__price">{money(p.price * (order.get(p.id) ?? 0))}</span>
                </div>
                <div class="cart__qty">
                  <button type="button" aria-label={S.stage.cart.less} onClick={() => onChange(p.id, -1)}>
                    −
                  </button>
                  <span>{order.get(p.id)}</span>
                  <button type="button" aria-label={S.stage.cart.more} disabled={(order.get(p.id) ?? 0) >= MAX_QTY} onClick={() => onChange(p.id, 1)}>
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {offers.length > 0 && (
          <>
            <h3 class="cart__sub">{S.stage.cart.recommended}</h3>
            <ul class="cart__offers">
              {offers.map((p) => (
                <li key={p.id} class="cart__offer">
                  <img class="cart__offer-img" src={productImage(p.image)} alt="" />
                  <span class="cart__name">{p.name}</span>
                  <span class="cart__price">{money(p.price)}</span>
                  <button type="button" class="cart__add" onClick={() => onChange(p.id, 1)}>
                    {S.stage.cart.add}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <footer class="cart__foot">
        <span class="cart__total">
          {S.stage.cart.total} <strong>{money(orderTotal(menu, order))}</strong>
        </span>
        <button type="button" class="stage__cta cart__pay" disabled={count === 0} onClick={onPay}>
          {S.stage.cart.pay}
        </button>
      </footer>
    </section>
  );
}
