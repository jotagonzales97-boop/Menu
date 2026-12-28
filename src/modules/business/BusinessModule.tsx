import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import type { Account, Guest, Listing } from '@/core/listings/types';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Photo } from '@/shared/listings/Card';
import { Choice } from '@/shared/listings/Fields';
import { resume } from '@/shared/listings/draft';
import { dayName, everything, fromListing, type Item } from '@/shared/listings/show';
import './business.css';

const T = listingsText.business;
const TABS = ['all', 'confirmed', 'review', 'draft', 'past', 'dates'] as const;
type Tab = (typeof TABS)[number];

const past = (l: Listing, today: string) => l.kind === 'event' && !!l.day && l.day < today;
const tabOf = (l: Listing, today: string): Exclude<Tab, 'all' | 'dates'> => (l.status === 'draft' ? 'draft' : past(l, today) ? 'past' : l.status === 'live' ? 'confirmed' : 'review');

/**
 * Whoever publishes: everything of theirs (drafts, waiting, confirmed, past), who answered that they go to each one,
 * and the dates of the city that are coming, to hold something on them.
 */
export function BusinessModule() {
  usePageTitle(T.page);
  const [account, setAccount] = useState<Account | null>(() => services.host.account());
  return (
    <div class="hm bz">
      <Header current="/business" />
      <main>{account ? <Mine account={account} onLeave={() => (services.host.leave(), setAccount(null))} /> : <SignIn onIn={() => setAccount(services.host.account())} />}</main>
      <Footer />
    </div>
  );
}

function SignIn({ onIn }: { onIn: () => void }) {
  const [who, setWho] = useState({ name: '', phone: '', email: '', password: '' });
  const [wrong, setWrong] = useState(false);
  const server = services.directory.mode === 'server';
  const put = (key: keyof typeof who) => (e: { currentTarget: HTMLInputElement }) => {
    const value = e.currentTarget.value;
    setWho((w) => ({ ...w, [key]: value }));
  };
  const enter = async (e: Event) => {
    e.preventDefault();
    const ok = who.name.trim() && who.phone.replace(/\D/g, '').length >= 8 && (!server || (who.email.includes('@') && who.password.length >= 8));
    if (ok && (await services.host.enter({ ...who, name: who.name.trim() }))) onIn();
    else setWrong(true);
  };
  return (
    <form class="bz-sign hm-wrap" noValidate onSubmit={enter}>
      <h1 class="hm-title">
        <Title a={T.signTitle} b={T.signAccent} />
      </h1>
      <p>{T.signText}</p>
      <label>
        {T.name}
        <input type="text" autocomplete="name" value={who.name} onInput={put('name')} />
      </label>
      <label>
        {T.phone}
        <input type="tel" autocomplete="tel" value={who.phone} onInput={put('phone')} />
      </label>
      {server && (
        <>
          <label>
            {T.email}
            <input type="email" autocomplete="email" value={who.email} onInput={put('email')} />
          </label>
          <label>
            {T.password}
            <input type="password" autocomplete="current-password" value={who.password} onInput={put('password')} />
          </label>
        </>
      )}
      {wrong && (
        <p class="bz-wrong" role="alert">
          {T.wrong}
        </p>
      )}
      <button type="submit" class="hm-btn hm-btn--brand">
        {T.enter}
      </button>
      <small>{server ? T.first : T.device}</small>
    </form>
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
  useEffect(() => void load(), []);

  const list = mine ?? [];
  const of = (t: Tab) => (t === 'all' ? list : list.filter((l) => tabOf(l, today) === t));
  // the soonest first; what is over, the latest first
  const shown = [...of(tab)].sort((a, b) => (tab === 'past' ? b.day.localeCompare(a.day) : (a.day || '9999').localeCompare(b.day || '9999')));
  const feasts = everything([], today, moment)
    .filter((i) => i.day)
    .sort((a, b) => a.day.localeCompare(b.day));
  const start = (from: Partial<Listing>) => {
    resume.value = from;
  };

  return (
    <div class="hm-wrap bz-in">
      <header class="bz-head">
        <div>
          <p class="hm-kicker">{T.hello(account.name)}</p>
          <h1 class="hm-title">
            <Title a={T.title} b={T.accent} />
          </h1>
        </div>
        <a class="hm-btn hm-btn--brand" href="/join" onClick={() => start({})}>
          {T.create}
        </a>
        <button type="button" class="bz-link" onClick={onLeave}>
          {T.leave}
        </button>
      </header>
      {services.directory.mode === 'device' && <p class="bz-test">{T.device}</p>}
      <Choice label={T.title} options={TABS.map((t) => [t, t === 'dates' ? T.tabs[t] : `${T.tabs[t]} ${of(t).length}`] as const)} value={tab} onPick={setTab} />
      {lost && <p role="alert">{T.lost}</p>}

      {tab === 'dates' ? (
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
      {mine && tab !== 'dates' && !shown.length && <p class="bz-empty">{T.empty[tab]}</p>}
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
