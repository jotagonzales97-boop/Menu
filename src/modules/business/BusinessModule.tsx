import { useEffect, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { assets } from '@/config/assets';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { listingsText } from '@/config/strings/listings';
import { shopText } from '@/config/strings/shop';
import { cityNow } from '@/core/events/calendar';
import { planOn } from '@/core/listings/rank';
import type { Account, Guest, Listing, Numbers } from '@/core/listings/types';
import { formatUsd } from '@/core/lodging/quote';
import { AppShell, type Tab as Section } from '@/shared/brand/AppShell';
import { Title, usePageTitle } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { Photo } from '@/shared/listings/Card';
import { draft, resume } from '@/shared/listings/draft';
import { Choice } from '@/shared/listings/Fields';
import { Icon } from '@/shared/listings/Icon';
import { Register } from '@/shared/listings/Register';
import { dayName, everything, fromListing, type Item } from '@/shared/listings/show';
import { ExitButton, Figure, Woven } from '@/shared/loom/pieces';
import './business.css';

const T = listingsText.business;
const TABS = ['all', 'confirmed', 'review', 'draft', 'past'] as const;
type Tab = (typeof TABS)[number];
type View = 'home' | 'mine' | 'dates' | 'offers';

const past = (l: Listing, today: string) => l.kind === 'event' && !!l.day && l.day < today;
const tabOf = (l: Listing, today: string): Exclude<Tab, 'all'> => (l.status === 'draft' ? 'draft' : past(l, today) ? 'past' : l.status === 'live' ? 'confirmed' : 'review');
/** What makes a card worth stopping at: each one that is missing is offered to be added. */
const PARTS = ['photo', 'gallery', 'story', 'hours', 'price', 'whatsapp', 'link'] as const;

/**
 * The app of whoever publishes, apart from the site: how their card is doing, everything of theirs with who goes,
 * the dates of the city and how to come out first.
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
  if (account) return <Mine key={account.phone} account={account} onLeave={() => (services.host.leave(), setAccount(null))} />;
  return (
    <AppShell cls="bz">
      <Register host={services.host} server={services.directory.mode === 'server'} onIn={() => setAccount(services.host.account())} />
    </AppShell>
  );
}

function Mine({ account, onLeave }: { account: Account; onLeave: () => void }) {
  const [{ today, moment }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [mine, setMine] = useState<Listing[] | null>(null);
  const [lost, setLost] = useState(false);
  const [view, setView] = useState<View>('home');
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
  const next = list.filter((l) => l.kind === 'event' && l.day >= today && l.status !== 'draft').sort((a, b) => a.day.localeCompare(b.day))[0];
  const feasts = everything([], today, moment)
    .filter((i) => i.day)
    .sort((a, b) => a.day.localeCompare(b.day));
  const start = (from: Partial<Listing>) => {
    resume.value = from;
    if (account.business) draft.value = { ...draft.value, name: account.business };
  };
  const total = (k: keyof Numbers) => Object.values(numbers).reduce((n, x) => n + x[k], 0);
  const missing = face ? PARTS.filter((k) => !face[k].length) : [];
  const done = face ? Math.round(((PARTS.length - missing.length) / PARTS.length) * 100) : 0;
  const share = () => {
    const data = { title: face?.name ?? '', url: `${location.origin}/#ahora` };
    void (navigator.share ? navigator.share(data) : navigator.clipboard.writeText(data.url).then(() => setCopied(true))).catch(() => undefined);
  };
  const [copied, setCopied] = useState(false);
  const tabs: readonly Section<View>[] = [
    { id: 'home', label: T.views.home, icon: 'home' },
    { id: 'mine', label: T.views.mine, icon: 'stall' },
    { id: 'dates', label: T.views.dates, icon: 'week' },
    { id: 'offers', label: T.views.offers, icon: 'heart' },
  ];

  const rows = (items: readonly Listing[]) => (
    <ul class="bz-list">
      {items.map((l) => {
        const over = past(l, today);
        return (
          <Row key={l.id} item={fromListing(l, today)} state={over ? T.state.past : T.state[l.status]} tone={over ? 'past' : l.status} subject={l.status === 'draft' || l.kind === 'business' ? '' : l.id} named>
            {l.status === 'draft' && (
              <>
                <a class="pn-btn pn-btn--red" href="/join" onClick={() => start(l)}>
                  {T.go}
                </a>
                <button type="button" class="pn-btn" onClick={() => void services.host.removeDraft(l.id).then(load)}>
                  {T.drop}
                </button>
              </>
            )}
            {l.status === 'live' && !over && (
              <a class="pn-btn" href={`/join/${l.id}`}>
                {T.fix}
              </a>
            )}
            {over && (
              <a class="pn-btn pn-btn--red" href="/join" onClick={() => start({ ...l, id: crypto.randomUUID(), day: '', status: 'pending' })}>
                {T.repeat}
              </a>
            )}
          </Row>
        );
      })}
    </ul>
  );

  return (
    <AppShell
      cls="bz"
      tabs={tabs}
      at={view}
      onGo={setView}
      action={
        <ExitButton onOut={onLeave}>
          {T.leave}
        </ExitButton>
      }
    >
      {lost && <p role="alert">{T.lost}</p>}

      {view === 'home' && (
        <>
          <header class="bz-head">
            <p class="hm-kicker">{T.hello(account.business || account.name)}</p>
            <h1 class="pn-title">
              <Title a={T.title} b={T.accent} />
            </h1>
            {/* what the city sees of them, through one of its portals */}
            <Portal stone="clasico" class="bz-portal">
              {face ? <Photo item={fromListing(face, today)} /> : <img src={assets.site.logo} alt="" />}
            </Portal>
            {face && (
              <>
                <strong class="bz-name">{face.name}</strong>
                <span class={`bz-chip bz-chip--${face.status}`}>{T.state[face.status]}</span>
              </>
            )}
          </header>

          <div class="bz-do">
            <a class="pn-btn pn-btn--red" href="/join" onClick={() => start({})}>
              <Icon id="plus" />
              {T.create}
            </a>
            <button type="button" class="pn-btn" onClick={share}>
              <Icon id="share" />
              {copied ? T.copied : T.share}
            </button>
          </div>

          <dl class="pn-figures bz-figures">
            {(['views', 'clicks', 'saves'] as const).map((k) => (
              <div key={k}>
                <strong>
                  <Figure>{total(k)}</Figure>
                </strong>
                <span>{T.numbers[k]}</span>
              </div>
            ))}
          </dl>
          {total('views') > 0 && (
            <div class="bz-card">
              <p>{T.reach(Math.round((total('clicks') / total('views')) * 100))}</p>
              <Woven value={total('clicks')} max={total('views')} label={T.numbers.clicks} />
            </div>
          )}

          {face && (
            <div class="bz-card">
              <h2 class="pn-h">{T.complete(done)}</h2>
              <Woven value={done} max={100} label={T.complete(done)} />
              {missing.length ? (
                <>
                  <p>{T.missingText}</p>
                  <div class="bz-do">
                    {missing.map((k) => (
                      <a key={k} class="pn-btn" href={face.status === 'live' ? `/join/${face.id}` : '/join'} onClick={() => face.status !== 'live' && start(face)}>
                        <Icon id="plus" />
                        {T.parts[k]}
                      </a>
                    ))}
                  </div>
                </>
              ) : (
                <p>{T.completeDone}</p>
              )}
            </div>
          )}

          {next && (
            <>
              <h2 class="pn-h">{T.next}</h2>
              {rows([next])}
            </>
          )}
          {services.directory.mode === 'device' && <p class="bz-test">{T.device}</p>}
        </>
      )}

      {view === 'mine' && (
        <>
          <h1 class="pn-title">{T.views.mine}</h1>
          <div class="pn-row">
            <Choice label={T.views.mine} options={TABS.map((t) => [t, `${T.tabs[t]} ${of(t).length}`] as const)} value={tab} onPick={setTab} />
          </div>
          {rows(shown)}
          {mine && !shown.length && <p class="bz-empty">{T.empty[tab]}</p>}
        </>
      )}

      {view === 'dates' && (
        <>
          <h1 class="pn-title">{T.views.dates}</h1>
          <p>{T.datesText}</p>
          <ul class="bz-list">
            {feasts.map((f) => (
              <Row key={f.id} item={f} state={f.kind} tone="live" subject={f.id} named={false}>
                <a class="pn-btn pn-btn--red" href="/join" onClick={() => start({ kind: 'event', day: f.day })}>
                  {T.hold}
                </a>
              </Row>
            ))}
          </ul>
          {!feasts.length && <p class="bz-empty">{T.empty.dates}</p>}
        </>
      )}

      {view === 'offers' && (
        <>
          <h1 class="pn-title">{T.views.offers}</h1>
          <p>{T.offersText}</p>
          <div class="bz-offers">
            {offers.map((o) => (
              <article key={o.plan} class={`bz-plan bz-plan--${o.plan}`}>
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
                      <button key={l.id} type="button" class="pn-btn" disabled={on || sent} onClick={() => void services.host.wantPlan(l.id, o.plan).then(() => setAsked((a) => [...a, `${l.id}:${o.plan}`]))}>
                        {on ? T.onPlan(l.name, l.planUntil) : sent ? T.planSent(l.name) : T.wantPlan(l.name)}
                      </button>
                    );
                  })}
                {!list.some((l) => l.status === 'live' || l.status === 'pending') && <small>{T.offersNeed}</small>}
              </article>
            ))}
          </div>
        </>
      )}
    </AppShell>
  );
}

/** One thing with its date; with something to answer about, how many go and, for one's own, who. */
function Row({ item, state, tone, subject, named, children }: { item: Item; state: string; tone: string; subject: string; named: boolean; children?: preact.ComponentChildren }) {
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
        <span class={`bz-chip bz-chip--${tone}`}>{state}</span>
        {item.day && (
          <b>
            {day}
            <small>{month}</small>
          </b>
        )}
        <h2>{item.name || T.noDate}</h2>
      </div>
      <div class="bz-row__words">
        {item.facts.hours && (
          <p class="bz-fact">
            <Icon id="clock" />
            {item.facts.hours}
          </p>
        )}
        {item.address && (
          <p class="bz-fact">
            <Icon id="pin" />
            {item.address}
          </p>
        )}
        {subject && (
          <div class="bz-row__count">
            <strong>
              <Figure>{yes}</Figure>
            </strong>
            <span>
              {T.goingWord}
              {named && all.length > yes && ` · ${T.notGoing(all.length - yes)}`}
            </span>
            {named && (
              <button type="button" class="pn-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
                {T.guests}
              </button>
            )}
          </div>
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
                <button type="button" class="pn-btn" onClick={() => setExample(true)}>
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
