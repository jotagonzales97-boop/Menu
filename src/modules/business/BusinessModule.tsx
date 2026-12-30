import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { planOn } from '@/core/listings/rank';
import type { Account, Guest, Listing, Numbers } from '@/core/listings/types';
import { formatUsd } from '@/core/lodging/quote';
import { shopText } from '@/config/strings/shop';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { assets } from '@/config/assets';
import { Photo } from '@/shared/listings/Card';
import { Choice } from '@/shared/listings/Fields';
import { draft, resume } from '@/shared/listings/draft';
import { Register } from '@/shared/listings/Register';
import { dayName, everything, fromListing, type Item } from '@/shared/listings/show';
import './business.css';

const T = listingsText.business;
const TABS = ['all', 'confirmed', 'review', 'draft', 'past', 'dates', 'offers'] as const;
type Tab = (typeof TABS)[number];

const past = (l: Listing, today: string) => l.kind === 'event' && !!l.day && l.day < today;
const tabOf = (l: Listing, today: string): Exclude<Tab, 'all' | 'dates' | 'offers'> => (l.status === 'draft' ? 'draft' : past(l, today) ? 'past' : l.status === 'live' ? 'confirmed' : 'review');

/**
 * Whoever publishes: everything of theirs (drafts, waiting, confirmed, past), who answered that they go to each one,
 * and the dates of the city that are coming, to hold something on them.
 */
export function BusinessModule() {
  usePageTitle(T.page);
  const [account, setAccount] = useState<Account | null>(() => services.host.account());
  useEffect(() => {
    if (location.hash !== '#demo') return;
    void services.demo('business').then(() => {
      setAccount(services.host.account());
      scrollTo(0, 0);
    });
  }, []);
  return (
    <div class={`hm bz${account ? ' bz--in' : ''}`}>
      <Header current="/business" />
      <main>{account ? <Mine key={account.phone} account={account} onLeave={() => (services.host.leave(), setAccount(null))} /> : <Register host={services.host} server={services.directory.mode === 'server'} onIn={() => setAccount(services.host.account())} />}</main>
      <Footer />
    </div>
  );
}

function Mine({ account, onLeave }: { account: Account; onLeave: () => void }) {
  const [{ today, moment }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [mine, setMine] = useState<Listing[] | null>(null);
  const [lost, setLost] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const load = () =>
    services.host.mine().then(
      (l) => (setMine(l), setLost(false)),
      () => setLost(true),
    );
  const [numbers, setNumbers] = useState<Record<string, Numbers>>({});
  const [asked, setAsked] = useState<readonly string[]>([]);
  useEffect(() => void load(), []);
  useEffect(() => void services.host.numbers().then(setNumbers, () => undefined), [mine]);
  const [offers] = useState(() => services.office.read().offers.filter((o) => o.on));

  const list = mine ?? [];
  const face = list.find((l) => l.status === 'live' && l.kind === 'business') ?? list[0];
  const of = (t: Tab) => (t === 'all' ? list : list.filter((l) => tabOf(l, today) === t));
  // the soonest first; what is over, the latest first
  const shown = [...of(tab)].sort((a, b) => (tab === 'past' ? b.day.localeCompare(a.day) : (a.day || '9999').localeCompare(b.day || '9999')));
  const feasts = everything([], today, moment)
    .filter((i) => i.day)
    .sort((a, b) => a.day.localeCompare(b.day));
  const start = (from: Partial<Listing>) => {
    resume.value = from;
    if (account.business) draft.value = { ...draft.value, name: account.business };
  };

  return (
    <div class="hm-wrap bz-in">
      <header class="bz-head">
        <p class="hm-kicker">{T.hello(account.business || account.name)}</p>
        <h1 class="hm-title">
          <Title a={T.title} b={T.accent} />
        </h1>
        {/* what the city sees of them, through one of its portals */}
        <Portal stone="clasico" class="bz-portal">
          {face ? <Photo item={fromListing(face, today)} /> : <img src={assets.site.logo} alt="" />}
        </Portal>
        {face && <strong class="bz-name">{face.name}</strong>}
        <a class="hm-btn hm-btn--brand" href="/join" onClick={() => start({})}>
          {T.create}
        </a>
      </header>
      {services.directory.mode === 'device' && <p class="bz-test">{T.device}</p>}
      <dl class="bz-totals">
        {(['views', 'clicks', 'saves'] as const).map((k) => (
          <div key={k}>
            <dt>{T.numbers[k]}</dt>
            <dd>{Object.values(numbers).reduce((n, x) => n + x[k], 0)}</dd>
          </div>
        ))}
      </dl>
      <div class="bz-tabs">
      <Choice label={T.title} options={TABS.map((t) => [t, t === 'dates' || t === 'offers' ? T.tabs[t] : `${T.tabs[t]} ${of(t).length}`] as const)} value={tab} onPick={setTab} />
      </div>
      {lost && <p role="alert">{T.lost}</p>}

      {tab === 'offers' ? (
        <div class="bz-offers">
          <p>{T.offersText}</p>
          {offers.map((o) => (
            <article key={o.plan} class={`bz-plan--${o.plan}`}>
              <h2>{listingsText.plans[o.plan].name}</h2>
              <p>{listingsText.plans[o.plan].text}</p>
              <strong>
                {o.cents ? formatUsd(o.cents, shopText.currency) : listingsText.ask} · {T.days(o.days)}
              </strong>
              {list
                .filter((l) => l.status === 'live' || l.status === 'pending')
                .map((l) => {
                  const on = planOn(l, today) === o.plan;
                  const sent = asked.includes(`${l.id}:${o.plan}`);
                  return (
                    <button key={l.id} type="button" disabled={on || sent} onClick={() => void services.host.wantPlan(l.id, o.plan).then(() => setAsked((a) => [...a, `${l.id}:${o.plan}`]))}>
                      {on ? T.onPlan(l.name, l.planUntil) : sent ? T.planSent(l.name) : T.wantPlan(l.name)}
                    </button>
                  );
                })}
              {!list.some((l) => l.status === 'live' || l.status === 'pending') && <small>{T.offersNeed}</small>}
            </article>
          ))}
        </div>
      ) : tab === 'dates' ? (
        <ul class="bz-list">
          {feasts.map((f) => (
            <Row key={f.id} item={f} state={f.kind} subject={f.id} named={false}>
              <a href="/join" onClick={() => start({ kind: 'event', day: f.day })}>
                {T.hold}
              </a>
            </Row>
          ))}
        </ul>
      ) : (
        <ul class="bz-list">
          {shown.map((l) => {
            const over = past(l, today);
            return (
              <Row key={l.id} item={fromListing(l, today)} state={over ? T.state.past : l.kind === 'business' && l.status === 'live' ? `${T.business}, ${T.state.live.toLowerCase()}` : T.state[l.status]} subject={l.status === 'draft' || l.kind === 'business' ? '' : l.id} named>
                {l.status === 'draft' && (
                  <>
                    <a href="/join" onClick={() => start(l)}>
                      {T.go}
                    </a>
                    <button type="button" onClick={() => void services.host.removeDraft(l.id).then(load)}>
                      {T.drop}
                    </button>
                  </>
                )}
                {l.status === 'live' && !over && <a href={`/join/${l.id}`}>{T.fix}</a>}
                {over && (
                  <a href="/join" onClick={() => start({ ...l, id: crypto.randomUUID(), day: '', status: 'pending' })}>
                    {T.repeat}
                  </a>
                )}
              </Row>
            );
          })}
        </ul>
      )}
      {mine && tab !== 'dates' && tab !== 'offers' && !shown.length && <p class="bz-empty">{T.empty[tab]}</p>}
      <button type="button" class="bz-link" onClick={onLeave}>
        {T.leave}
      </button>
    </div>
  );
}

/** One thing with its date; with something to answer about, how many go and, for one's own, who. */
function Row({ item, state, subject, named, children }: { item: Item; state: string; subject: string; named: boolean; children?: preact.ComponentChildren }) {
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [example, setExample] = useState(false);
  useEffect(() => {
    if (!subject) return;
    if (named) void services.host.guests(subject).then(setGuests, () => setGuests([]));
    void services.directory.going(subject).then(setCount);
  }, [subject]);
  const all: readonly Guest[] = example ? T.exampleGuests.map((name, i) => ({ name, answer: i % 4 === 3 ? 'no' : 'yes' })) : (guests ?? []);
  const yes = example || guests ? all.filter((g) => g.answer === 'yes').length : count;
  const [day, month] = item.day ? dayName(item.day).split(' ') : [];
  return (
    <li class="bz-row">
      <div class="bz-row__photo">
        <Photo item={item} />
        {item.day && (
          <b>
            {day}
            <small>{month}</small>
          </b>
        )}
      </div>
      <div class="bz-row__words">
        <small>{state}</small>
        <h2>{item.name || T.noDate}</h2>
        <p>{[item.facts.hours, item.address].filter(Boolean).join(' · ')}</p>
        {subject && (
          <p class="bz-row__count">
            <strong>{T.going(yes)}</strong>
            {named && all.length > yes && <span>{T.notGoing(all.length - yes)}</span>}
            {named && (
              <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
                {T.guests}
              </button>
            )}
          </p>
        )}
        {open && (
          <div class="bz-guests">
            {all.length ? (
              <ul>
                {all.map((g, i) => (
                  <li key={i} class={g.answer === 'yes' ? 'is-yes' : ''}>
                    {g.name || T.unnamed} <small>{g.answer === 'yes' ? T.yes : T.no}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{T.noGuests}</p>
            )}
            {example ? (
              <p>{T.exampleNote}</p>
            ) : (
              !all.length &&
              services.directory.mode === 'device' && (
                <button type="button" onClick={() => setExample(true)}>
                  {T.example}
                </button>
              )
            )}
          </div>
        )}
        <div class="bz-row__go">{children}</div>
      </div>
    </li>
  );
}
