import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { assets } from '@/config/assets';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { DEMO_CASHIER } from '@/config/shop';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { Mark, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Stock } from '@/shared/shop/Stock';
import './till.css';

const T = listingsText.till;

/** The cashier's screen: only the counter. They say who they are, so each sale carries their name. */
export function TillModule() {
  usePageTitle(T.page);
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [cashiers, setCashiers] = useState(() => services.office.read().cashiers);
  const [who, setWho] = useState('');
  useEffect(() => {
    if (location.hash !== '#demo') return;
    void services.demo('till').then(() => {
      setCashiers(services.office.read().cashiers);
      setWho(DEMO_CASHIER);
    });
  }, []);
  return (
    <div class="hm tl">
      <header class="tl-top">
        <a href="/">
          <Mark src={assets.site.logo} cls="hm-mark--logo" />
        </a>
        {who && (
          <button type="button" onClick={() => setWho('')}>
            {T.change(who)}
          </button>
        )}
      </header>
      <main>
        <h1 class="hm-title">
          <Title a={T.title} b={T.accent} />
        </h1>
        <p class="tl-test">{T.test}</p>
        {who ? (
          <Stock office={services.office} today={today} by={who} />
        ) : (
          <div class="tl-who">
            <h2>{T.who}</h2>
            {(cashiers.length ? cashiers : [T.generic]).map((name) => (
              <button key={name} type="button" onClick={() => setWho(name)}>
                {name}
              </button>
            ))}
            {!cashiers.length && <p>{T.none}</p>}
          </div>
        )}
      </main>
    </div>
  );
}
