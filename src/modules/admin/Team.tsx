import { useState } from 'preact/hooks';
import { explore } from '@/config/explore';
import { listingsText } from '@/config/strings/listings';
import { shopText } from '@/config/strings/shop';
import type { Entry } from '@/core/listings/types';
import type { Office, OfficeState, Offer } from '@/core/office/office';
import { Icon } from '@/shared/listings/Icon';
import { Switch } from '@/shared/loom/pieces';

const T = listingsText.team;

/** Who works at the counter, what is offered to businesses and who they are. Each part opens when asked for. */
export function Team({ office, entries }: { office: Office; entries: Entry[] }) {
  const [state, setState] = useState<OfficeState>(() => office.read());
  const [name, setName] = useState('');
  const apply = (change: (s: OfficeState) => OfficeState) => {
    const next = change(office.read());
    office.write(next);
    setState(next);
  };
  const offer = (plan: Offer['plan'], part: Partial<Offer>) => apply((s) => ({ ...s, offers: s.offers.map((o) => (o.plan === plan ? { ...o, ...part } : o)) }));
  /** One per phone: that is how a business is told apart. */
  const businesses = [...new Set(entries.map((e) => e.contact.phone).filter(Boolean))].map((phone) => {
    const theirs = entries.filter((e) => e.contact.phone === phone);
    return { phone, person: theirs[0]!.contact.person, theirs };
  });
  const head = (icon: 'user' | 'coin' | 'stall', title: string, small: string) => (
    <summary>
      <span class="pn-fold__nook">
        <Icon id={icon} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{small}</small>
      </span>
      <Icon id="down" />
    </summary>
  );

  return (
    <div class="ad-team">
      <details class="pn-fold" open>
        {head('user', T.cashiers, T.count(state.cashiers.length))}
        <div class="pn-fold__in">
          <ul class="ad-chips">
            {state.cashiers.map((c) => (
              <li key={c}>
                {c}
                <button type="button" aria-label={T.remove(c)} onClick={() => apply((s) => ({ ...s, cashiers: s.cashiers.filter((x) => x !== c) }))}>
                  <Icon id="skip" />
                </button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const who = name.trim();
              if (who) apply((s) => ({ ...s, cashiers: [...new Set([...s.cashiers, who])] }));
              setName('');
            }}
          >
            <input type="text" maxLength={40} aria-label={T.cashierName} placeholder={T.cashierName} value={name} onInput={(e) => setName(e.currentTarget.value)} />
            <button type="submit" class="pn-btn pn-btn--red">
              {T.add}
            </button>
          </form>
        </div>
      </details>

      <details class="pn-fold">
        {head('coin', T.offers, state.offers.filter((o) => o.on).map((o) => listingsText.plans[o.plan].name).join(' · '))}
        <div class="pn-fold__in">
          {state.offers.map((o) => (
            <fieldset key={o.plan}>
              <label class="pn-switch">
                <span class="ad-plan">{listingsText.plans[o.plan].name}</span>
                <Switch label={T.offered} checked={o.on} onChange={(on) => offer(o.plan, { on })} />
              </label>
              <label>
                {T.price(shopText.currency)}
                <input type="number" min="0" value={o.cents ? o.cents / 100 : ''} placeholder={T.ask} onChange={(e) => offer(o.plan, { cents: Math.max(0, Math.round(Number(e.currentTarget.value) * 100) || 0) })} />
              </label>
              <label>
                {T.days}
                <input type="number" min="1" value={o.days} onChange={(e) => offer(o.plan, { days: Math.max(1, Math.round(Number(e.currentTarget.value)) || o.days) })} />
              </label>
            </fieldset>
          ))}
        </div>
      </details>

      <h2 class="pn-h">{T.businesses}</h2>
      {!businesses.length && <p class="ad-empty">{T.noBusinesses}</p>}
      {businesses.map((b) => (
        <details key={b.phone} class="pn-fold">
          {head('stall', b.theirs[0]!.listing.name, `${b.person} · ${T.listings(b.theirs.length)}`)}
          <div class="pn-fold__in">
            <ul class="ad-theirs">
              {b.theirs.map((e) => (
                <li key={e.listing.id}>
                  <span>{e.listing.name}</span>
                  <small>{listingsText.admin.status[e.listing.status]}</small>
                </li>
              ))}
            </ul>
            <div class="ad-short">
              <a class="pn-btn" href={`tel:+${b.phone}`}>
                {T.call}
              </a>
              <a class="pn-btn pn-btn--red" href={`${explore.chat}${b.phone}`} target="_blank" rel="noopener">
                {T.write}
              </a>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
