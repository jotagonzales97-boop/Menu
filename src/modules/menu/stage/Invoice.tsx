import { S } from '@/config/strings';
import type { Receipt } from '@/core/menu/receipt';
import { money as formatMoney } from '@/shared/money';
import './invoice.css';

/**
 * The invoice shown after paying (a plain page above the 3D stage, so it stays still). No payment is
 * processed here: this is what the visitor shows at the counter.
 */
export function Invoice({ receipt: r, onDone }: { receipt: Receipt; onDone: () => void }) {
  const money = (cents: number): string => formatMoney(cents, r.currency);
  return (
    <div class="invoice" role="dialog" aria-modal="true" aria-label={S.stage.invoice.title}>
      <div class="invoice__sheet">
        <h2 class="invoice__title">{S.stage.invoice.title}</h2>
        <p class="invoice__meta">
          {S.stage.invoice.number} {r.number} · {new Date(r.issuedAt).toLocaleString(S.locale)}
        </p>
        <ul class="invoice__lines">
          {r.lines.map((l) => (
            <li key={l.id}>
              <span class="invoice__row">
                <span>
                  {l.qty} × {l.name}
                </span>
                <span>{money(l.unit * l.qty)}</span>
              </span>
              {l.extras.map((e) => (
                <span class="invoice__row invoice__sub" key={e.name}>
                  <span>
                    + {e.name} × {e.qty}
                  </span>
                  <span>{e.total > 0 ? money(e.total) : S.stage.edit.free}</span>
                </span>
              ))}
              {l.note && <em>{l.note}</em>}
            </li>
          ))}
        </ul>
        {r.note && (
          <p class="invoice__meta">
            {S.stage.invoice.notes}: {r.note}
          </p>
        )}
        <p class="invoice__total">
          <span>{S.stage.invoice.total}</span>
          <strong>{money(r.total)}</strong>
        </p>
        <p class="invoice__meta">
          {S.stage.invoice.payWith}: {S.stage.pay.methods[r.method]}
        </p>
        <p class="invoice__note">{S.stage.invoice.note}</p>
        <button type="button" class="invoice__btn" onClick={onDone}>
          {S.stage.invoice.newOrder}
        </button>
      </div>
    </div>
  );
}
