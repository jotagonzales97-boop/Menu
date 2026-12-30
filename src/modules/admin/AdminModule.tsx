import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { exploreText } from '@/config/strings/explore';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { fold } from '@/core/guide/deck';
import { blank, entryOf } from '@/core/listings/parse';
import { planOn } from '@/core/listings/rank';
import { STATUSES, type Ask, type Entry, type Listing, type Status } from '@/core/listings/types';
import { AppShell, type Tab as Section } from '@/shared/brand/AppShell';
import { Title, usePageTitle } from '@/shared/brand/Chrome';
import { Photo } from '@/shared/listings/Card';
import { Choice } from '@/shared/listings/Fields';
import { fromListing } from '@/shared/listings/show';
import { Held, Inventory, money, Note, Sales, useCounter } from '@/shared/shop/counter';
import { Editor } from './Editor';
import { Team } from './Team';
import { ExitButton, Figure } from '@/shared/loom/pieces';
import './admin.css';

const T = listingsText.admin;

/** The states of a listing, and those somebody asked something about. */
type Tab = Status | 'asks' | 'wants';
// a draft is nobody's business but its owner's: it has no tab, and the desk does not bring it
const TABS: readonly Tab[] = ['pending', 'asks', 'wants', ...STATUSES.filter((s) => s !== 'draft' && s !== 'pending')];
const { desk } = services;
type Part = 'home' | 'listings' | 'shop' | 'team';

/** The team's app: what waits, the businesses of the city, the shop of the brand and who comes in. */
export function AdminModule() {
  usePageTitle(T.page);
  const [inside, setInside] = useState(!desk.locked());
  const [ready, setReady] = useState(location.hash !== '#demo');
  useEffect(() => void (ready || services.demo('admin').then(() => setReady(true))), []);
  if (!ready) return <AppShell cls="ad">{null}</AppShell>;
  if (!inside)
    return (
      <AppShell cls="ad">
        <SignIn onIn={() => setInside(true)} />
      </AppShell>
    );
  return (
    <Desk
      onLocked={() => setInside(false)}
      onOut={() => {
        desk.signOut();
        setInside(false);
      }}
    />
  );
}

function SignIn({ onIn }: { onIn: () => void }) {
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: Event) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget as HTMLFormElement);
    setBusy(true);
    const ok = await desk.signIn(String(data.get('email')), String(data.get('password')));
    setBusy(false);
    setWrong(!ok);
    if (ok) onIn();
  };
  return (
    <form class="hm-wrap ad-sign" onSubmit={submit}>
      <h1 class="hm-title">
        <Title a={T.title} b={T.accent} />
      </h1>
      <label class="ls-field">
        <span>{T.email}</span>
        <input type="email" name="email" autocomplete="username" required />
      </label>
      <label class="ls-field">
        <span>{T.password}</span>
        <input type="password" name="password" autocomplete="current-password" required />
      </label>
      {wrong && (
        <p class="ls-note" role="alert">
          {T.wrong}
        </p>
      )}
      <button type="submit" class="hm-btn hm-btn--brand" disabled={busy}>
        {T.signIn}
      </button>
    </form>
  );
}

function Desk({ onLocked, onOut }: { onLocked: () => void; onOut: () => void }) {
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('pending');
  const [query, setQuery] = useState('');
  const [part, setPart] = useState<Part>('home');
  const counter = useCounter(services.office, today, T.boss);
  const [stockTab, setStockTab] = useState<'stock' | 'held' | 'sales'>('stock');
  /** The listing being edited: one of the list, or a new one. */
  const [chosen, setChosen] = useState<Entry | null>(null);

  const load = async () => {
    try {
      setEntries(await desk.all());
      setFailed(false);
    } catch {
      if (desk.locked()) onLocked();
      else setFailed(true);
    }
  };
  useEffect(() => void load(), []);
  // nothing to review: straight to what is shown
  useEffect(() => {
    if (entries) setTab(entries.some((e) => e.listing.status === 'pending') ? 'pending' : entries.some((e) => e.asks.length) ? 'asks' : of('wants').length ? 'wants' : 'live');
  }, [entries === null]);


  const out = services.directory.mode === 'server' && (
    <ExitButton onOut={onOut}>
      {T.signOut}
    </ExitButton>
  );
  if (failed || !entries) {
    return (
      <AppShell cls="ad" action={out}>
        <div class="ad-wait" role="status">
          {failed && (
            <>
              <p>{T.loadError}</p>
              <button type="button" class="pn-btn pn-btn--red" onClick={() => void load()}>
                {T.retry}
              </button>
            </>
          )}
        </div>
      </AppShell>
    );
  }

  const of = (s: Tab) => entries.filter((e) => (s === 'asks' ? e.asks.length > 0 : s === 'wants' ? e.listing.status === 'live' && e.contact.wants !== 'free' && planOn(e.listing, today) === 'free' : e.listing.status === s));
  const sum = (key: 'views' | 'clicks' | 'saves') => entries.reduce((n, e) => n + e[key], 0);
  const list = of(tab).filter((e) => fold(e.listing.name).includes(fold(query)));
  const samples = entries.filter((e) => e.listing.sample);

  const save = async (entry: Entry, solved?: Ask) => {
    const next = solved ? { ...entry, asks: entry.asks.filter((a) => a.id !== solved.id) } : entry;
    await desk.save(next);
    if (solved) await desk.dismiss(entry.listing.id, solved.id);
    await load();
    setChosen(next);
    // the list stays on the requests until this one has none left
    setTab((t) => (t === 'asks' && next.asks.length ? t : next.listing.status));
  };
  const remove = async (listing: Listing) => {
    await desk.remove(listing);
    await load();
    setChosen(null);
  };
  const fill = async () => {
    for (const e of samples.length ? samples : await services.samples()) await (samples.length ? desk.remove(e.listing) : desk.save(e));
    setChosen(null);
    await load();
  };

  const open = (to: Tab) => {
    setTab(to);
    setChosen(null);
    setPart('listings');
    scrollTo(0, 0);
  };
  const asks = entries.reduce((n, e) => n + e.asks.length, 0);
  const waits = [
    [T.waits.pending, of('pending').length, () => open('pending')],
    [T.waits.asks, asks, () => open('asks')],
    [T.waits.wants, of('wants').length, () => open('wants')],
    [T.waits.held, counter.held.length, () => (setStockTab('held'), setPart('shop'), scrollTo(0, 0))],
  ] as const;
  const guide = [
    [T.totals.live, of('live').length],
    [T.totals.paid, of('live').filter((e) => planOn(e.listing, today) !== 'free').length],
    [T.totals.views, sum('views')],
    [T.totals.clicks, sum('clicks')],
    [T.totals.saves, sum('saves')],
  ] as const;
  const tabs: readonly Section<Part>[] = [
    { id: 'home', label: T.parts.home, icon: 'home', badge: waits.reduce((n, w) => n + w[1], 0) },
    { id: 'listings', label: T.parts.listings, icon: 'stall' },
    { id: 'shop', label: T.parts.shop, icon: 'box', badge: counter.held.length },
    { id: 'team', label: T.parts.team, icon: 'user' },
  ];
  const fresh = () => {
    setChosen(entryOf(blank(crypto.randomUUID(), today)));
    setPart('listings');
  };

  return (
    <AppShell cls={`ad${chosen && part === 'listings' ? ' is-editing' : ''}`} tabs={tabs} at={part} onGo={setPart} action={out}>
      <h1 class="pn-title">{T.parts[part]}</h1>

      {part === 'home' && (
        <>
          <p>{T.hello}</p>
          <h2 class="pn-h">{T.waiting}</h2>
          <div class="pn-figures">
            {waits.map(([label, n, go]) => (
              <button key={label} type="button" class={n ? 'is-hot' : ''} onClick={go}>
                <strong>
                  <Figure>{n}</Figure>
                </strong>
                <span>{label}</span>
              </button>
            ))}
          </div>
          <h2 class="pn-h">{T.guide}</h2>
          <dl class="pn-figures">
            {guide.map(([label, n]) => (
              <div key={label}>
                <strong>
                  <Figure>{n}</Figure>
                </strong>
                <span>{label}</span>
              </div>
            ))}
          </dl>
          <h2 class="pn-h">{T.today}</h2>
          <dl class="pn-figures">
            <div>
              <strong>
                <Figure>{counter.sold.reduce((n, x) => n + x.qty, 0)}</Figure>
              </strong>
              <span>{listingsText.office.soldToday}</span>
            </div>
            <div>
              <strong>
                <Figure>{money(counter.sold.reduce((n, x) => n + x.cents, 0))}</Figure>
              </strong>
              <span>{listingsText.office.cashToday}</span>
            </div>
          </dl>
          <h2 class="pn-h">{T.shortcuts}</h2>
          <div class="ad-short">
            <button type="button" class="pn-btn pn-btn--red" onClick={fresh}>
              {T.fresh}
            </button>
            <a class="pn-btn" href="/caja">
              {listingsText.team.till}
            </a>
            <a class="pn-btn" href="/tienda">
              {T.catalogue}
            </a>
          </div>
          {services.directory.mode === 'device' && (
            <div class="ad-device">
              <p>{T.device}</p>
              <button type="button" class="pn-btn" onClick={() => void fill()}>
                {samples.length ? T.dropSamples : T.samples}
              </button>
            </div>
          )}
        </>
      )}

      {part === 'shop' && (
        <>
          <div class="pn-row">
            <Choice
              label={T.parts.shop}
              options={[
                ['stock', listingsText.office.tabs.stock],
                ['held', `${listingsText.office.tabs.held} ${counter.held.length}`],
                ['sales', listingsText.office.tabs.sales],
              ] as const}
              value={stockTab}
              onPick={setStockTab}
            />
          </div>
          {stockTab === 'stock' ? <Inventory counter={counter} boss /> : stockTab === 'held' ? <Held counter={counter} /> : <Sales counter={counter} />}
          <Note counter={counter} />
        </>
      )}

      {part === 'team' && <Team office={services.office} entries={entries} />}

      {part === 'listings' && (
        <div class="ad-cols">
          <section class="ad-list">
            <button type="button" class="pn-btn pn-btn--red" onClick={fresh}>
              {T.fresh}
            </button>
            <div class="pn-row">
              <Choice label={T.title} options={TABS.map((s) => [s, `${T.tabs[s]} ${of(s).length}`] as const)} value={tab} onPick={setTab} />
            </div>
            <input type="search" aria-label={T.search} placeholder={T.search} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
            <ul key={tab}>
              {list.map((e) => {
                const item = fromListing(e.listing, today);
                return (
                  <li key={item.id}>
                    <button type="button" aria-current={chosen?.listing.id === item.id} onClick={() => setChosen(e)}>
                      <Photo item={item} />
                      <span>
                        <strong>{item.name}</strong>
                        <small>
                          {exploreText.categories[item.category]} · {listingsText.plans[tab === 'pending' ? e.contact.wants : item.plan].name}
                          {e.asks.length > 0 && ` · ${T.ask[e.asks[0]!.kind]}`}
                          {item.sample && ` · ${exploreText.sample}`}
                        </small>
                      </span>
                      {tab === 'live' && <b>{e.views}</b>}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!list.length && <p class="ad-empty">{query ? exploreText.none : T.empty[tab]}</p>}
          </section>
          {chosen ? (
            <Editor key={chosen.listing.id} entry={chosen} all={entries.map((e) => e.listing)} isNew={!entries.some((e) => e.listing.id === chosen.listing.id)} today={today} onSave={save} onRemove={remove} onBack={() => setChosen(null)} />
          ) : (
            <p class="ad-pick">{T.pick}</p>
          )}
        </div>
      )}
    </AppShell>
  );
}
