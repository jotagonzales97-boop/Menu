import { useEffect, useRef, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { directory as cfg } from '@/config/directory';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { checkAsk, withCountry } from '@/core/listings/check';
import { LIMITS, webLink } from '@/core/listings/parse';
import { ASKS, BLOCKED, type Ask, type Listing } from '@/core/listings/types';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Card } from '@/shared/listings/Card';
import { AboutFields, Ask as Field, Choice, WhereFields } from '@/shared/listings/Fields';
import { fromListing } from '@/shared/listings/show';

const T = listingsText.fix;
const F = listingsText.form;
const J = listingsText.join;

/** Asks for something about a listing that is shown: its owner corrects it or takes it off, anyone reports a problem. */
export function Fix({ id }: { id: string }) {
  usePageTitle(T.page);
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  /** undefined while it is being looked for; null when it is not shown. */
  const [listing, setListing] = useState<Listing | null>();
  const [ask, setAsk] = useState<Ask>(() => ({ id: crypto.randomUUID(), kind: 'edit', person: '', phone: '', note: '', proposal: null, sentAt: today }));
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<'filling' | 'sending' | 'failed' | 'blocked' | 'done'>('filling');
  const opened = useRef(Date.now());
  const trap = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void services.directory.live().then((all) => setListing(all.find((l) => l.id === id) ?? null));
  }, [id]);

  const draft = listing && (ask.proposal ?? listing);
  const problems = listing ? checkAsk(ask, listing, today) : {};
  const shown = tried ? problems : {};
  const change = (part: Partial<Listing>) => setAsk({ ...ask, proposal: { ...draft!, ...part } });

  const send = async (e: Event) => {
    e.preventDefault();
    if (Object.keys(problems).length) {
      setTried(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.is-wrong :is(input, textarea)')?.focus());
      return;
    }
    if (trap.current!.value || Date.now() - opened.current < cfg.minFillMs) return setState('done');
    setState('sending');
    const p = ask.kind === 'edit' ? draft! : null;
    try {
      await services.directory.ask(id, { ...ask, phone: withCountry(ask.phone, cfg.countryCode), proposal: p && { ...p, whatsapp: withCountry(p.whatsapp, cfg.countryCode), link: webLink(p.link) } });
      setState('done');
      scrollTo(0, 0);
    } catch (err) {
      setState((err as Error).message === BLOCKED ? 'blocked' : 'failed');
    }
  };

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
        {listing === null || state === 'done' ? (
          <section class="hm-wrap jn-done" role="status">
            {state === 'done' && (
              <h2 class="hm-title">
                <Title a={T.done.title} b={T.done.accent} />
              </h2>
            )}
            <p>{state === 'done' ? T.done.text : T.missing}</p>
            <a class="hm-btn hm-btn--brand" href="/explore">
              {state === 'done' ? T.done.back : T.missingLink}
            </a>
          </section>
        ) : (
          listing &&
          draft && (
            <div class="hm-wrap jn-cols">
              <form noValidate onSubmit={send}>
                {services.directory.mode === 'device' && <p class="ls-note">{J.device}</p>}
                <div class="ls-field">
                  <span>{T.what}</span>
                  <Choice
                    label={T.what}
                    options={ASKS.map((k) => [k, T.kinds[k]] as const)}
                    value={ask.kind}
                    onPick={(kind) => {
                      setTried(false);
                      setAsk({ ...ask, kind });
                    }}
                  />
                </div>
                <div class="ls-form">
                  {ask.kind === 'edit' && (
                    <>
                      <AboutFields listing={draft} problems={shown} onChange={change} />
                      <WhereFields listing={draft} problems={shown} onChange={change} />
                    </>
                  )}
                  <Field label={T.note[ask.kind]} optional={ask.kind !== 'report'} problem={shown.note} wide>
                    <textarea rows={3} maxLength={LIMITS.note} value={ask.note} placeholder={T.notePlaceholder[ask.kind]} onInput={(e) => setAsk({ ...ask, note: e.currentTarget.value })} />
                  </Field>
                  <Field label={J.person} optional={ask.kind === 'report'} problem={shown.person}>
                    <input type="text" autocomplete="name" maxLength={LIMITS.person} value={ask.person} onInput={(e) => setAsk({ ...ask, person: e.currentTarget.value })} />
                  </Field>
                  <Field label={J.phone} optional={ask.kind === 'report'} problem={shown.phone}>
                    <input type="tel" autocomplete="tel" maxLength={20} value={ask.phone} placeholder={F.whatsappPlaceholder} onInput={(e) => setAsk({ ...ask, phone: e.currentTarget.value })} />
                  </Field>
                  <p class="ls-field--wide jn-private">
                    {ask.kind !== 'report' && T.who} {J.private}
                  </p>
                </div>
                <input ref={trap} class="hm-sr" type="text" name="website2" tabIndex={-1} autocomplete="off" aria-label={J.trap} aria-hidden="true" />
                {(state === 'failed' || state === 'blocked') && (
                  <p class="ls-note" role="alert">
                    {J[state]}
                  </p>
                )}
                <div class="hm-actions jn-actions">
                  <button type="submit" class="hm-btn hm-btn--brand" disabled={state === 'sending'}>
                    {state === 'sending' ? J.sending : T.send[ask.kind]}
                  </button>
                </div>
              </form>
              <aside class="jn-preview">
                <h2>{ask.kind === 'edit' ? T.now : listing.name}</h2>
                <Card item={fromListing(ask.kind === 'edit' ? draft : listing, today)} />
              </aside>
            </div>
          )
        )}
      </main>
      <Footer />
    </div>
  );
}
