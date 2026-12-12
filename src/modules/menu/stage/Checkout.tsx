import { useSignal } from '@preact/signals';
import { assets } from '@/config/assets';
import { S } from '@/config/strings';
import { money as formatMoney } from '@/shared/money';
import { buildReceipt, type PayMethod, type Receipt } from '@/core/menu/receipt';
import type { OrderSummary } from './menuSheet';
import './checkout.css';

const METHODS: PayMethod[] = ['qr', 'card', 'cash'];

/**
 * Payment screen over the 3D stage (plain page, not part of the scene, so it stays still):
 * pick QR, card or cash, then issue the receipt. No payment is processed here; the receipt is
 * what the visitor shows at the counter.
 */
export function Checkout({ order, onClose, onDone }: { order: OrderSummary; onClose: () => void; onDone: () => void }) {
  const method = useSignal<PayMethod | null>(null);
  const receipt = useSignal<Receipt | null>(null);
  const menu = order.menu;
  if (!menu) return null;
  const currency = menu.currency;
  const money = (cents: number): string => formatMoney(cents, currency);
  const total = buildReceipt(menu, order.order, 'cash', 0).total;
  const r = receipt.value;

  return (
    <div class="checkout" role="dialog" aria-modal="true" aria-label={S.stage.checkout.title}>
      <div class="checkout__sheet">
        {r ? (
          <>
            <h2 class="checkout__title">{S.stage.checkout.receipt}</h2>
            <p class="checkout__meta">
              {S.stage.checkout.number} {r.number} · {new Date(r.issuedAt).toLocaleString('es')}
            </p>
            <ul class="checkout__lines">
              {r.lines.map((l) => (
                <li key={l.id}>
                  <span>
                    {l.qty} × {l.name}
                  </span>
                  <span>{money(l.total)}</span>
                </li>
              ))}
            </ul>
            <p class="checkout__total">
              <span>{S.stage.checkout.total}</span>
              <strong>{money(r.total)}</strong>
            </p>
            <p class="checkout__meta">
              {S.stage.checkout.payWith}: {S.stage.checkout.methods[r.method]}
            </p>
            <p class="checkout__note">{S.stage.checkout.note}</p>
            <button type="button" class="checkout__btn checkout__btn--main" onClick={onDone}>
              {S.stage.checkout.newOrder}
            </button>
          </>
        ) : (
          <>
            <h2 class="checkout__title">{S.stage.checkout.title}</h2>
            <p class="checkout__total">
              <span>{S.stage.checkout.total}</span>
              <strong>{money(total)}</strong>
            </p>
            <div class="checkout__methods">
              {METHODS.map((m) => (
                <button type="button" key={m} class="checkout__method" aria-pressed={method.value === m} onClick={() => (method.value = m)}>
                  {S.stage.checkout.methods[m]}
                </button>
              ))}
            </div>
            {method.value && (
              <div class="checkout__detail">
                {method.value === 'qr' &&
                  (assets.payment.qr ? <img class="checkout__qr" src={assets.payment.qr} alt={S.stage.checkout.methods.qr} /> : <p class="checkout__qr checkout__qr--missing">{S.stage.checkout.qrMissing}</p>)}
                <p>{S.stage.checkout.methodHint[method.value]}</p>
              </div>
            )}
            <div class="checkout__actions">
              <button type="button" class="checkout__btn" onClick={onClose}>
                {S.stage.checkout.back}
              </button>
              <button
                type="button"
                class="checkout__btn checkout__btn--main"
                disabled={!method.value}
                onClick={() => method.value && (receipt.value = buildReceipt(menu, order.order, method.value, Date.now()))}
              >
                {S.stage.checkout.issue}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
