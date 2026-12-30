import { useState } from 'preact/hooks';
import { listingsText } from '@/config/strings/listings';
import { shopText } from '@/config/strings/shop';
import type { Office, OfficeState, Offer } from '@/core/office/office';
import type { Entry } from '@/core/listings/types';

const T = listingsText.team;

/** Who comes in (cashiers and businesses) and what is offered to businesses. Only for the administrator. */
export function Team({ office, entries }: { office: Office; entries: Entry[] }) {
  const [state, setState] = useState<OfficeState>(() => office.read());
  const [name, setName] = useState('');
  const apply = (change: (s: OfficeState) => OfficeState) => {
    const next = change(office.read());
    office.write(next);
    setState(next);
  };
  const offer = (plan: Offer['plan'], part: Partial<Offer>) => apply((s) => ({ ...s, offers: s.offers.map((o) => (o.plan === plan ? { ...o, ...part } : o)) }));
  /** One line per phone: that is how a business is told apart. */
  const businesses = [...new Map(entries.filter((e) => e.contact.phone).map((e) => [e.contact.phone, e.contact.person])).entries()].map(([phone, person]) => ({ phone, person, theirs: entries.filter((e) => e.contact.phone === phone) }));

  return (
    <div class="ad-team">
      <section>
        <h2>{T.roles}</h2>
        <ul>
          {T.role.map(([who, what]) => (
            <li key={who}>
              <strong>{who}</strong>
              <span>{what}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{T.cashiers}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const who = name.trim();
            if (who) apply((s) => ({ ...s, cashiers: [...new Set([...s.cashiers, who])] }));
            setName('');
          }}
        >
          <input type="text" maxLength={40} aria-label={T.cashierName} placeholder={T.cashierName} value={name} onInput={(e) => setName(e.currentTarget.value)} />
          <button type="submit">{T.add}</button>
        </form>
        <ul>
          {state.cashiers.map((c) => (
            <li key={c}>
              <strong>{c}</strong>
              <button type="button" onClick={() => apply((s) => ({ ...s, cashiers: s.cashiers.filter((x) => x !== c) }))}>
                {T.remove}
              </button>
            </li>
          ))}
        </ul>
        <a href="/caja">{T.till}</a>
      </section>

      <section>
        <h2>{T.offers}</h2>
        <ul>
          {state.offers.map((o) => (
            <li key={o.plan}>
              <strong>{listingsText.plans[o.plan].name}</strong>
              <label>
                {T.days}
                <input type="number" min="1" value={o.days} onChange={(e) => offer(o.plan, { days: Math.max(1, Math.round(Number(e.currentTarget.value)) || o.days) })} />
              </label>
              <label>
                {T.price(shopText.currency)}
                <input type="number" min="0" value={o.cents ? o.cents / 100 : ''} placeholder={T.ask} onChange={(e) => offer(o.plan, { cents: Math.max(0, Math.round(Number(e.currentTarget.value) * 100) || 0) })} />
              </label>
              <label>
                <input type="checkbox" checked={o.on} onChange={(e) => offer(o.plan, { on: e.currentTarget.checked })} />
                {T.offered}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{T.businesses(businesses.length)}</h2>
        {!businesses.length && <p>{T.noBusinesses}</p>}
        <ul>
          {businesses.map((b) => (
            <li key={b.phone}>
              <strong>{b.theirs[0]!.listing.name}</strong>
              <span>
                {b.person} · <a href={`tel:+${b.phone}`}>{b.phone}</a> · {T.listings(b.theirs.length)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
