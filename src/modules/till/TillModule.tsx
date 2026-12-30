import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { DEMO_CASHIER } from '@/config/shop';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { free } from '@/core/office/office';
import { AppShell, type Tab } from '@/shared/brand/AppShell';
import { usePageTitle } from '@/shared/brand/Chrome';
import { Sheet } from '@/shared/listings/Card';
import { Held, Inventory, money, nameOf, Note, photoOf, Sales, useCounter, type Counter } from '@/shared/shop/counter';
import { ExitButton, Figure, Step } from '@/shared/loom/pieces';
import './till.css';

const T = listingsText.till;
type View = 'sell' | 'held' | 'sales' | 'stock';

/** The cashier's app: only the counter. They say who they are, so each sale carries their name. */
export function TillModule() {
  usePageTitle(T.page);
  const [cashiers, setCashiers] = useState(() => services.office.read().cashiers);
  const [who, setWho] = useState('');
  useEffect(() => {
    if (location.hash !== '#demo') return;
    void services.demo('till').then(() => {
      setCashiers(services.office.read().cashiers);
      setWho(DEMO_CASHIER);
    });
  }, []);
  if (who) return <Counting key={who} who={who} onChange={() => setWho('')} />;
  return (
    <AppShell cls="tl">
      <h1 class="pn-title">{T.who}</h1>
      <p class="tl-test">{T.test}</p>
      <div class="tl-who">
        {(cashiers.length ? cashiers : [T.generic]).map((name) => (
          <button key={name} type="button" onClick={() => setWho(name)}>
            <b>{name.slice(0, 1)}</b>
            {name}
          </button>
        ))}
      </div>
      {!cashiers.length && <p class="tl-test">{T.none}</p>}
    </AppShell>
  );
}

function Counting({ who, onChange }: { who: string; onChange: () => void }) {
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const counter = useCounter(services.office, today, who);
  const [view, setView] = useState<View>('sell');
  const tabs: readonly Tab<View>[] = [
    { id: 'sell', label: T.tabs.sell, icon: 'shop' },
    { id: 'held', label: T.tabs.held, icon: 'note', badge: counter.held.length },
    { id: 'sales', label: T.tabs.sales, icon: 'coin' },
    { id: 'stock', label: T.tabs.stock, icon: 'box' },
  ];
  const units = counter.sold.reduce((n, s) => n + s.qty, 0);
  return (
    <AppShell
      cls="tl"
      tabs={tabs}
      at={view}
      onGo={setView}
      action={
        <ExitButton onOut={onChange}>
          {T.change(who)}
        </ExitButton>
      }
    >
      <h1 class="pn-title">{T.tabs[view]}</h1>
      {view === 'sell' && (
        <>
          <dl class="pn-figures">
            <div>
              <strong>
                <Figure>{units}</Figure>
              </strong>
              <span>{listingsText.office.soldToday}</span>
            </div>
            <div class="is-hot">
              <strong>
                <Figure>{money(counter.sold.reduce((n, s) => n + s.cents, 0))}</Figure>
              </strong>
              <span>{listingsText.office.cashToday}</span>
            </div>
          </dl>
          <Sell counter={counter} />
        </>
      )}
      {view === 'held' && <Held counter={counter} />}
      {view === 'sales' && <Sales counter={counter} />}
      {view === 'stock' && <Inventory counter={counter} />}
      <Note counter={counter} />
    </AppShell>
  );
}

/** Big pictures to touch; then size, how many, and charge. */
function Sell({ counter }: { counter: Counter }) {
  const [chosen, setChosen] = useState('');
  return (
    <>
      <ul class="tl-grid">
        {counter.state.products.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setChosen(p.id)}>
              <img src={photoOf(p.id)} alt="" />
              <strong>{nameOf(p.id)}</strong>
              <span>{p.price ? money(p.price) : listingsText.office.noPrice}</span>
            </button>
          </li>
        ))}
      </ul>
      {chosen && <Charge key={chosen} id={chosen} counter={counter} onClose={() => setChosen('')} />}
    </>
  );
}

function Charge({ id, counter, onClose }: { id: string; counter: Counter; onClose: () => void }) {
  const p = counter.state.products.find((x) => x.id === id)!;
  const [size, setSize] = useState(p.sizes[0]!);
  const [qty, setQty] = useState(1);
  const left = free(counter.state, id, size);
  return (
    <Sheet label={nameOf(id)} onClose={onClose} cls="tl-sheet">
      <div class="tl-charge">
        <img src={photoOf(id)} alt="" />
        <h2>{nameOf(id)}</h2>
        {p.sizes.length > 1 && (
          <div class="tl-sizes" role="group">
            {p.sizes.map((z) => (
              <button key={z} type="button" aria-pressed={z === size} onClick={() => setSize(z)}>
                {z}
              </button>
            ))}
          </div>
        )}
        <p>{left === null ? listingsText.office.uncounted : listingsText.office.free(left)}</p>
        <div class="tl-qty">
          <Step less label={listingsText.office.less} disabled={qty < 2} onClick={() => setQty(qty - 1)} />
          <strong>
            <Figure>{qty}</Figure>
          </strong>
          <Step label={listingsText.office.more} onClick={() => setQty(qty + 1)} />
        </div>
        <button
          type="button"
          class="tl-go"
          onClick={(e) => {
            if (counter.sale(id, size, qty)) e.currentTarget.closest('dialog')!.close();
            else onClose();
          }}
        >
          {p.price ? T.charge(money(p.price * qty)) : T.register}
        </button>
      </div>
    </Sheet>
  );
}
