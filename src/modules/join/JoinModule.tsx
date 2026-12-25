import { useRef, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { directory as cfg } from '@/config/directory';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { check, withCountry, type Field } from '@/core/listings/check';
import { blank, LIMITS, webLink } from '@/core/listings/parse';
import { BLOCKED, PLANS, type Contact, type Listing } from '@/core/listings/types';
import { formatUsd } from '@/core/lodging/quote';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { draft } from '@/shared/listings/draft';
import { Card } from '@/shared/listings/Card';
import { AboutFields, Ask, WhereFields } from '@/shared/listings/Fields';
import { fromListing } from '@/shared/listings/show';
import { Fix } from './Fix';
import './join.css';

const T = listingsText.join;
const F = listingsText.form;

/** Which questions belong to each step: it does not let go until they are right. */
const steps: Field[][] = [['name', 'short'], ['address', 'day', 'whatsapp', 'link'], ['person', 'phone']];

const start = (today: string): Listing => ({ ...blank(crypto.randomUUID(), today), ...draft.value });
const nobody: Contact = { person: '', phone: '', wants: 'free' };

const price = (plan: (typeof PLANS)[number]): string => {
  if (plan === 'free') return listingsText.plans.free.price;
  const cents = cfg.monthly[plan];
  return cents ? `${formatUsd(cents, listingsText.currency)} ${listingsText.month}` : listingsText.ask;
};

/** /join: a new listing. /join/<id>: something to say about one that is already shown. */
export function JoinModule() {
  const id = location.pathname.split('/')[2];
  return id ? <Fix key={id} id={id} /> : <Join />;
}

/** A business (or whoever holds an event) fills in its own card and sees it as it will look. */
function Join() {
  usePageTitle(T.page);
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [listing, setListing] = useState(() => start(today));
  const [contact, setContact] = useState(nobody);
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<'filling' | 'sending' | 'failed' | 'blocked' | 'done'>('filling');
  const opened = useRef(Date.now());
  const trap = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const problems = check(listing, contact, today);
  const mine = steps[step]!.filter((f) => problems[f]);
  const shown = tried ? problems : {};
  const change = (part: Partial<Listing>) => setListing({ ...listing, ...part });
  const go = (to: number) => {
    setTried(false);
    setStep(to);
    top.current!.scrollIntoView({ block: 'start' });
  };

  const send = async () => {
    // filled in by a program: it is told all is well and nothing is kept
    if (trap.current!.value || Date.now() - opened.current < cfg.minFillMs) return setState('done');
    setState('sending');
    try {
      const phone = withCountry(contact.phone, cfg.countryCode);
      await services.directory.submit({ ...listing, whatsapp: withCountry(listing.whatsapp, cfg.countryCode), link: webLink(listing.link) }, { ...contact, phone });
      setState('done');
      top.current!.scrollIntoView({ block: 'start' });
    } catch (e) {
      setState((e as Error).message === BLOCKED ? 'blocked' : 'failed');
    }
  };
  const submit = (e: Event) => {
    e.preventDefault();
    if (mine.length) {
      setTried(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.is-wrong input')?.focus());
    } else if (step < steps.length - 1) go(step + 1);
    else void send();
  };
  const again = () => {
    setListing(start(today));
    setContact(nobody);
    setState('filling');
    setStep(0);
    setTried(false);
    opened.current = Date.now();
  };

  const preview = fromListing({ ...listing, status: 'live', name: listing.name || F.namePlaceholder, short: listing.short || F.shortPlaceholder, plan: contact.wants, planUntil: today }, today);

  return (
    <div class="hm jn">
      <Header current="/join" />
      <main>
        <section class="jn-head">
          <div class="hm-wrap">
            <p class="hm-kicker">{T.kicker}</p>
            <h1>
              <Title a={T.title} b={T.accent} />
            </h1>
            <p>{T.lead}</p>
          </div>
        </section>
        <div class="hm-wrap jn-cols" ref={top}>
          {state === 'done' ? (
            <section class="jn-done" role="status">
              <h2 class="hm-title">
                <Title a={T.done.title} b={T.done.accent} />
              </h2>
              <p>{T.done.text}</p>
              {contact.wants !== 'free' && <p>{T.done.paid}</p>}
              <div class="hm-actions">
                <a class="hm-btn hm-btn--brand" href="/explore">
                  {T.done.explore}
                </a>
                <button type="button" class="hm-btn hm-btn--ghost" onClick={again}>
                  {T.done.again}
                </button>
              </div>
            </section>
          ) : (
            <form noValidate onSubmit={submit}>
              <ol class="jn-steps">
                {T.steps.map((s, i) => (
                  <li key={s} aria-current={i === step ? 'step' : undefined} class={i < step ? 'is-past' : ''}>
                    {i < step ? (
                      <button type="button" onClick={() => go(i)}>
                        {s}
                      </button>
                    ) : (
                      s
                    )}
                  </li>
                ))}
              </ol>
              {services.directory.mode === 'device' && <p class="ls-note">{T.device}</p>}
              <div class="ls-form">
                {step === 0 && <AboutFields listing={listing} problems={shown} onChange={change} />}
                {step === 1 && <WhereFields listing={listing} problems={shown} onChange={change} />}
                {step === 2 && (
                  <>
                    <fieldset class="jn-plans">
                      <legend>{T.plan}</legend>
                      {PLANS.map((p) => (
                        <label key={p}>
                          <input type="radio" name="plan" checked={contact.wants === p} onChange={() => setContact({ ...contact, wants: p })} />
                          <strong>{listingsText.plans[p].name}</strong>
                          <span>{listingsText.plans[p].text}</span>
                          <b>{price(p)}</b>
                        </label>
                      ))}
                      <small>{T.planNote}</small>
                    </fieldset>
                    <Ask label={T.person} problem={shown.person}>
                      <input type="text" autocomplete="name" maxLength={LIMITS.person} value={contact.person} onInput={(e) => setContact({ ...contact, person: e.currentTarget.value })} />
                    </Ask>
                    <Ask label={T.phone} problem={shown.phone}>
                      <input type="tel" autocomplete="tel" maxLength={20} value={contact.phone} placeholder={F.whatsappPlaceholder} onInput={(e) => setContact({ ...contact, phone: e.currentTarget.value })} />
                    </Ask>
                    <p class="ls-field--wide jn-private">
                      {T.private} {T.rules}
                    </p>
                  </>
                )}
              </div>
              <input ref={trap} class="hm-sr" type="text" name="website2" tabIndex={-1} autocomplete="off" aria-label={T.trap} aria-hidden="true" />
              {(state === 'failed' || state === 'blocked') && (
                <p class="ls-note" role="alert">
                  {T[state]}
                </p>
              )}
              <div class="hm-actions jn-actions">
                {step > 0 && (
                  <button type="button" class="hm-btn hm-btn--ghost" onClick={() => go(step - 1)}>
                    {T.back}
                  </button>
                )}
                <button type="submit" class="hm-btn hm-btn--brand" disabled={state === 'sending'}>
                  {state === 'sending' ? T.sending : step < steps.length - 1 ? T.next : T.send}
                </button>
              </div>
            </form>
          )}
          <aside class="jn-preview">
            <h2>{T.preview}</h2>
            <Card item={preview} />
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
