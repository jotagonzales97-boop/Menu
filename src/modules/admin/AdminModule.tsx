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
import { Mark, Title, usePageTitle } from '@/shared/brand/Chrome';
import { assets } from '@/config/assets';
import { Photo } from '@/shared/listings/Card';
import { Choice } from '@/shared/listings/Fields';
import { fromListing } from '@/shared/listings/show';
import { Stock } from '@/shared/shop/Stock';
import { Editor } from './Editor';
import { Team } from './Team';
import './admin.css';

const T = listingsText.admin;

/** The states of a listing, and those somebody asked something about. */
type Tab = Status | 'asks' | 'wants';
// a draft is nobody's business but its owner's: it has no tab, and the desk does not bring it
const TABS: readonly Tab[] = ['pending', 'asks', 'wants', ...STATUSES.filter((s) => s !== 'draft' && s !== 'pending')];
const { desk } = services;
/** The parts of the panel: the businesses of the city, the counter of the brand and who comes in. */
const PARTS = ['listings', 'shop', 'team'] as const;
type Part = (typeof PARTS)[number];

/** The team's panel: what businesses sent, what is shown, how much it is pushed and what it brings. */
export function AdminModule() {
  usePageTitle(T.page);
  const [inside, setInside] = useState(!desk.locked());
  const [ready, setReady] = useState(location.hash !== '#demo');
  useEffect(() => void (ready || services.demo('admin').then(() => setReady(true))), []);
  return (
    <div class="hm ad">
      <header class="ad-top">
        <div class="hm-wrap">
          <a href="/">
            <Mark src={assets.site.logo} cls="hm-mark--logo" />
          </a>
          {inside && services.directory.mode === 'server' && (
            <button
              type="button"
              onClick={() => {
                desk.signOut();
                setInside(false);
              }}
            >
              {T.signOut}
            </button>
          )}
        </div>
      </header>
      <main>{!ready ? null : inside ? <Desk onLocked={() => setInside(false)} /> : <SignIn onIn={() => setInside(true)} />}</main>
    </div>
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

function Desk({ onLocked }: { onLocked: () => void }) {
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('pending');
  const [query, setQuery] = useState('');
  const [part, setPart] = useState<Part>('listings');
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


  if (failed || !entries) {
    return (
      <div class="hm-wrap ad-wait" role="status">
        {failed && (
          <>
            <p>{T.loadError}</p>
            <button type="button" class="hm-btn hm-btn--brand" onClick={() => void load()}>
              {T.retry}
            </button>
          </>
        )}
      </div>
    );
  }

  const of = (s: Tab) => entries.filter((e) => (s === 'asks' ? e.asks.length > 0 : s === 'wants' ? e.listing.status === 'live' && e.contact.wants !== 'free' && planOn(e.listing, today) === 'free' : e.listing.status === s));
  const sum = (key: 'views' | 'clicks' | 'saves') => entries.reduce((n, e) => n + e[key], 0);
  const totals = [
    [T.totals.pending, of('pending').length + of('wants').length + entries.reduce((n, e) => n + e.asks.length, 0)],
    [T.totals.live, of('live').length],
    [T.totals.paid, of('live').filter((e) => planOn(e.listing, today) !== 'free').length],
    [T.totals.views, sum('views')],
    [T.totals.clicks, sum('clicks')],
    [T.totals.saves, sum('saves')],
  ] as const;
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

  const parts = (
    <nav class="ad-parts">
      {PARTS.map((id) => (
        <button key={id} type="button" aria-current={id === part ? 'page' : undefined} onClick={() => setPart(id)}>
          {T.parts[id]}
        </button>
      ))}
    </nav>
  );
  if (part !== 'listings')
    return (
      <div class="hm-wrap ad-desk">
        {parts}
        {services.directory.mode === 'device' && <p class="ls-note">{T.device}</p>}
        {part === 'shop' ? <Stock office={services.office} today={today} by={T.boss} boss /> : <Team office={services.office} entries={entries} />}
      </div>
    );

  return (
    <div class={`hm-wrap ad-desk${chosen ? ' is-editing' : ''}`}>
      {parts}
      {services.directory.mode === 'device' && (
        <div class="ls-note ad-device">
          <p>{T.device}</p>
          <button type="button" onClick={() => void fill()}>
            {samples.length ? T.dropSamples : T.samples}
          </button>
        </div>
      )}
      <div class="ad-head">
        <h1 class="hm-title">
          <Title a={T.title} b={T.accent} />
        </h1>
        <button type="button" class="hm-btn hm-btn--black" onClick={() => setChosen(entryOf(blank(crypto.randomUUID(), today)))}>
          {T.fresh}
        </button>
      </div>
      <dl class="ad-totals">
        {totals.map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <div class="ad-cols">
        <section class="ad-list">
          <Choice label={T.title} options={TABS.map((s) => [s, `${T.tabs[s]} ${of(s).length}`] as const)} value={tab} onPick={setTab} />
          <input type="search" aria-label={T.search} placeholder={T.search} value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
          <ul>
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
    </div>
  );
}
