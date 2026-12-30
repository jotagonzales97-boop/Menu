import type { ComponentChildren, TargetedEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { assets } from '@/config/assets';
import { directory as cfg } from '@/config/directory';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { exploreText } from '@/config/strings/explore';
import { listingsText } from '@/config/strings/listings';
import { cityNow } from '@/core/events/calendar';
import { check, withCountry, type Field } from '@/core/listings/check';
import { blank, LIMITS, webLink } from '@/core/listings/parse';
import { BLOCKED, CATEGORIES, MORE_PHOTOS, PLANS, type Contact, type Listing } from '@/core/listings/types';
import { formatUsd } from '@/core/lodging/quote';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { calm } from '@/shared/anim/fly';
import { Choice } from '@/shared/listings/Fields';
import { draft, resume } from '@/shared/listings/draft';
import { Icon } from '@/shared/listings/Icon';
import { dayName, listingPhoto } from '@/shared/listings/show';
import { shrinkPhoto } from '@/shared/photo';
import './create.css';

const T = listingsText.create;
const J = listingsText.join;
const F = listingsText.form;
const extras = ['price', 'lasts', 'whatsapp', 'link', 'story'] as const;
type Extra = (typeof extras)[number];

/** The questions, one at a time, and what of the listing is answered in each. */
const STEPS = ['what', 'photo', 'name', 'line', 'when', 'where', 'extras', 'who', 'plan'] as const;
type Step = (typeof STEPS)[number];
const answers: Partial<Record<Field, Step>> = { name: 'name', short: 'line', day: 'when', address: 'where', whatsapp: 'extras', link: 'extras', person: 'who', phone: 'who' };

/** An answer in writing: a slack thread under it that tightens, in red, as it is written. */
const Line = ({ label, hush, value, children }: { label: string; /** The question already says it. */ hush?: boolean; value: string; children: ComponentChildren }) => (
  <label class="cr-line" style={{ '--scene-part': Math.min(1, value.length / 12) }}>
    <span class={hush ? 'hm-sr' : ''}>{label}</span>
    {children}
    <i aria-hidden="true" />
  </label>
);

const price = (plan: (typeof PLANS)[number]): string => {
  if (plan === 'free') return listingsText.plans.free.price;
  const cents = cfg.monthly[plan];
  return cents ? `${formatUsd(cents, listingsText.currency)} ${listingsText.month}` : listingsText.ask;
};

/**
 * A business, or whoever holds an event, makes its invitation: the photo first and big, seen through a portal of the
 * city, and everything else written onto it as it is typed. It can stay as a draft in their profile, or be sent.
 */
export function Create() {
  usePageTitle(T.page);
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  // a business unless something else was asked for (a date to hold)
  const fresh = (): Listing => ({ ...blank(crypto.randomUUID(), today), kind: 'business', ...draft.value });
  const [listing, setListing] = useState<Listing>(() => ({ ...fresh(), ...resume.value }));
  const [contact, setContact] = useState<Contact>(() => {
    const me = services.host.account();
    return { person: me?.name ?? '', phone: me?.phone ?? '', wants: 'free' };
  });
  const [open, setOpen] = useState<readonly Extra[]>(() => extras.filter((k) => listing[k]));
  const [at, setAt] = useState(0);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'filling' | 'sending' | 'failed' | 'blocked' | 'done'>('filling');
  const opened = useRef(Date.now());
  const trap = useRef<HTMLInputElement>(null);

  useEffect(() => {
    resume.value = null;
  }, []);

  // each question is ready to be answered; not the first one, which would open the keyboard on arriving
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current) document.querySelector<HTMLElement>('.cr-ask .cr-line :is(input, textarea)')?.focus({ preventScroll: true });
    arrived.current = true;
  }, [at]);

  const event = listing.kind === 'event';
  const problems = check(listing, contact, today);
  const step = STEPS[at]!;
  const ask = (s: Step) => T.ask[s][event ? 1 : 0]!;
  /** What is wrong in the answers of one question. */
  const wrongAt = (s: Step) => (Object.keys(problems) as Field[]).find((f) => answers[f] === s);
  const missing = (Object.keys(problems) as Field[]).map((f) => T.fields[f]);
  const change = (part: Partial<Listing>) => {
    setNote('');
    setListing((l) => ({ ...l, ...part }));
  };
  const put = (key: keyof Listing) => (e: TargetedEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [key]: e.currentTarget.value });

  /** Pictures from a file picker or dropped on the page: the first is the cover, the rest go beside it. */
  const take = async (files: ArrayLike<File> | null | undefined, cover: boolean) => {
    const all = Array.from(files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!all.length) return;
    setBusy(true);
    try {
      const main = cover || !listing.photo ? all.shift() : undefined;
      if (main) change({ photo: await shrinkPhoto(main, cfg.photo.side, cfg.photo.maxChars) });
      const more: string[] = [];
      for (const f of all.slice(0, MORE_PHOTOS)) more.push(await shrinkPhoto(f, cfg.more.side, cfg.more.maxChars));
      if (more.length) setListing((l) => ({ ...l, gallery: [...l.gallery, ...more].slice(0, MORE_PHOTOS) }));
      setNote('');
    } catch {
      setNote(F.photoError);
    }
    setBusy(false);
  };
  const picked = (cover: boolean) => (e: TargetedEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    void take(input.files, cover).then(() => (input.value = ''));
  };

  const ready = () => ({ ...listing, whatsapp: withCountry(listing.whatsapp, cfg.countryCode), link: webLink(listing.link) });
  /** In test mode there is nobody to keep out: whoever publishes is in, under their name and phone. */
  const signIn = async () => {
    if (!services.host.account() && services.directory.mode === 'device') await services.host.enter({ name: contact.person.trim(), phone: contact.phone, business: listing.kind === 'business' ? listing.name.trim() : '' });
    return !!services.host.account();
  };
  const keep = async () => {
    if (!listing.name.trim() || problems.person || problems.phone || !(await signIn())) return setNote(T.draftNeeds);
    try {
      await services.host.saveDraft(ready());
      setNote(T.drafted);
    } catch {
      setNote(T.draftFailed);
    }
  };
  /** The button of each question goes on to the next; the last one sends. */
  const submit = (e: Event) => {
    e.preventDefault();
    setNote('');
    if (step === 'plan') return void send();
    const f = wrongAt(step);
    if (f) return setNote((problems[f] && F.problems[problems[f]]) || T.needs);
    setAt(at + 1);
  };
  const send = async () => {
    const first = STEPS.findIndex(wrongAt);
    if (first >= 0) {
      setTried(true);
      return setAt(first);
    }
    // filled in by a program: it is told all is well and nothing is kept
    if (trap.current!.value || Date.now() - opened.current < cfg.minFillMs) return setState('done');
    setState('sending');
    try {
      // the card is woven in red while it is sent
      await new Promise((r) => setTimeout(r, calm() ? 0 : 900));
      await signIn();
      await services.directory.submit(ready(), { ...contact, phone: withCountry(contact.phone, cfg.countryCode) });
      setState('done');
      scrollTo(0, 0);
    } catch (err) {
      setState((err as Error).message === BLOCKED ? 'blocked' : 'failed');
    }
  };
  const again = () => {
    draft.value = { name: '', category: 'eat' };
    setListing(fresh());
    setOpen([]);
    setTried(false);
    setAt(0);
    setState('filling');
    opened.current = Date.now();
  };

  const photo = listingPhoto(listing.photo);
  const when = event ? [listing.day && dayName(listing.day), listing.hours].filter(Boolean).join(', ') : listing.hours;

  return (
    <div class="hm cr">
      <Header current="/join" />
      <main onDragOver={(e) => e.preventDefault()} onDrop={(e) => (e.preventDefault(), void take(e.dataTransfer?.files, true))}>
        {photo && <img class="cr-glow" src={photo} alt="" aria-hidden="true" />}
        {state === 'done' ? (
          <section class="cr-done hm-wrap" role="status">
            <h1 class="hm-title">
              <Title a={J.done.title} b={J.done.accent} />
            </h1>
            <p>{J.done.text}</p>
            {contact.wants !== 'free' && <p>{J.done.paid}</p>}
            <div class="hm-actions">
              <a class="hm-btn hm-btn--brand" href="/business">
                {T.profile}
              </a>
              <button type="button" class="hm-btn hm-btn--ghost" onClick={again}>
                {J.done.again}
              </button>
            </div>
          </section>
        ) : (
          <form class="cr-form hm-wrap" noValidate onSubmit={submit}>
            <header class="cr-hello">
              <h1 class="hm-title">
                <Title a={event ? T.helloEvent : T.hello} b={event ? T.helloEventAccent : T.helloAccent} />
              </h1>
              <p>{T.helloText}</p>
            </header>

            {/* the card, as it will be seen, making itself as the questions are answered */}
            <div class={`cr-live notch${state === 'sending' ? ' is-woven' : ''}`}>
              <Portal stone="recoleta" width={1}>
                <img class={photo ? '' : 'cr-live__mark'} src={photo || (event ? assets.doorMarks.alma : assets.doorMarks.cocina)} alt="" />
              </Portal>
              <div>
                <small>{exploreText.categories[listing.category]}</small>
                <strong class={listing.name ? '' : 'is-empty'}>{listing.name || (event ? T.titleEvent : T.titleBusiness)}</strong>
                {listing.short && <p>{listing.short}</p>}
                {when && (
                  <span>
                    <Icon id={event ? 'week' : 'clock'} /> {when}
                  </span>
                )}
                {listing.address && (
                  <span>
                    <Icon id="pin" /> {listing.address}
                  </span>
                )}
              </div>
            </div>

            <div class="cr-path" role="group" aria-label={T.step(at + 1, STEPS.length)} style={{ '--scene-part': at / (STEPS.length - 1) }}>
              {STEPS.map((s, i) => (
                <button key={s} type="button" class={i <= at ? 'is-done' : ''} aria-current={i === at ? 'step' : undefined} aria-label={ask(s)} title={ask(s)} onClick={() => setAt(i)}>
                  <i class={tried && wrongAt(s) ? 'is-wrong' : ''} />
                </button>
              ))}
            </div>

            <fieldset class="cr-ask" key={step}>
              <legend>{ask(step)}</legend>
              {step === 'what' && (
                <>
                  <Choice label={ask('what')} options={(['business', 'event'] as const).map((k) => [k, T.kinds[k]] as const)} value={listing.kind} onPick={(k) => change({ kind: k, day: k === 'event' ? listing.day : '', hours: k === listing.kind ? listing.hours : '' })} />
                  <h2>{T.what}</h2>
                  <Choice label={T.what} options={CATEGORIES.map((c) => [c, exploreText.categories[c]] as const)} value={listing.category} onPick={(category) => change({ category })} />
                </>
              )}

              {step === 'photo' && (
                <div class="cr-shots">
                  <label class="cr-shot cr-shot--main">
                    {photo ? <img src={photo} alt="" /> : <Icon id="plus" />}
                    <span>{busy ? T.photoBusy : photo ? T.photoChange : event ? T.photoEvent : T.photoBusiness}</span>
                    <input class="hm-sr" type="file" accept="image/*" multiple onChange={picked(true)} />
                  </label>
                  {photo &&
                    listing.gallery.map((g, i) => (
                      <button key={i} type="button" class="cr-shot" aria-label={T.moreRemove(i + 1)} onClick={() => change({ gallery: listing.gallery.filter((_, n) => n !== i) })}>
                        <img src={g} alt="" />
                        <Icon id="skip" />
                      </button>
                    ))}
                  {photo && listing.gallery.length < MORE_PHOTOS && (
                    <label class="cr-shot">
                      <Icon id="plus" />
                      <span>{T.moreAdd}</span>
                      <input class="hm-sr" type="file" accept="image/*" multiple onChange={picked(false)} />
                    </label>
                  )}
                  {photo && (
                    <button type="button" class="cr-plain" onClick={() => change({ photo: '' })}>
                      {T.photoRemove}
                    </button>
                  )}
                  <small>{T.photoHint}</small>
                </div>
              )}

              {step === 'name' && (
                <Line label={ask('name')} hush value={listing.name}>
                  <input type="text" maxLength={LIMITS.name} value={listing.name} placeholder={event ? F.eventPlaceholder : F.namePlaceholder} onInput={put('name')} />
                </Line>
              )}
              {step === 'line' && (
                <Line label={ask('line')} hush value={listing.short}>
                  <input type="text" maxLength={LIMITS.short} value={listing.short} placeholder={F.shortPlaceholder} onInput={put('short')} />
                </Line>
              )}
              {step === 'when' &&
                (event ? (
                  <div class="cr-two">
                    <Line label={T.date} value={listing.day}>
                      <input type="date" min={today} value={listing.day} onInput={put('day')} />
                    </Line>
                    <Line label={T.time} value={listing.hours}>
                      <input type="time" value={listing.hours} onInput={put('hours')} />
                    </Line>
                  </div>
                ) : (
                  <Line label={T.hours} hush value={listing.hours}>
                    <input type="text" maxLength={LIMITS.hours} value={listing.hours} placeholder={F.hoursPlaceholder} onInput={put('hours')} />
                  </Line>
                ))}
              {step === 'where' && (
                <>
                  <Line label={ask('where')} hush value={listing.address}>
                    <input type="text" autocomplete="street-address" maxLength={LIMITS.address} value={listing.address} placeholder={F.addressPlaceholder} onInput={put('address')} />
                  </Line>
                  <small>{T.mapNote}</small>
                </>
              )}

              {step === 'extras' && (
                <>
                  <div class="ls-choice">
                    {extras.map((k) => (
                      <button
                        key={k}
                        type="button"
                        class={open.includes(k) ? 'is-on' : ''}
                        aria-pressed={open.includes(k)}
                        onClick={() => {
                          const on = open.includes(k);
                          setOpen(on ? open.filter((o) => o !== k) : [...open, k]);
                          if (on) change({ [k]: '' });
                        }}
                      >
                        {T.add[k]}
                      </button>
                    ))}
                  </div>
                  {open.includes('price') && (
                    <Line label={F.price} value={listing.price}>
                      <input type="text" maxLength={LIMITS.price} value={listing.price} placeholder={F.pricePlaceholder} onInput={put('price')} />
                    </Line>
                  )}
                  {open.includes('lasts') && (
                    <Line label={F.lasts} value={listing.lasts}>
                      <input type="text" maxLength={LIMITS.lasts} value={listing.lasts} placeholder={F.lastsPlaceholder} onInput={put('lasts')} />
                    </Line>
                  )}
                  {open.includes('whatsapp') && (
                    <Line label={F.whatsapp} value={listing.whatsapp}>
                      <input type="tel" inputMode="tel" maxLength={20} value={listing.whatsapp} placeholder={F.whatsappPlaceholder} onInput={put('whatsapp')} />
                    </Line>
                  )}
                  {open.includes('link') && (
                    <Line label={F.link} value={listing.link}>
                      <input type="text" inputMode="url" autocapitalize="off" maxLength={LIMITS.link} value={listing.link} placeholder={F.linkPlaceholder} onInput={put('link')} />
                    </Line>
                  )}
                  {open.includes('story') && (
                    <Line label={F.story} value={listing.story}>
                      <textarea rows={3} maxLength={LIMITS.story} value={listing.story} placeholder={F.storyPlaceholder} onInput={put('story')} />
                    </Line>
                  )}
                </>
              )}

              {step === 'who' && (
                <>
                  <Line label={J.person} value={contact.person}>
                    <input type="text" autocomplete="name" maxLength={LIMITS.person} value={contact.person} onInput={(e) => {
                      const person = e.currentTarget.value;
                      setNote('');
                      setContact((c) => ({ ...c, person }));
                    }} />
                  </Line>
                  <Line label={J.phone} value={contact.phone}>
                    <input type="tel" autocomplete="tel" maxLength={20} value={contact.phone} placeholder={F.whatsappPlaceholder} onInput={(e) => {
                      const phone = e.currentTarget.value;
                      setNote('');
                      setContact((c) => ({ ...c, phone }));
                    }} />
                  </Line>
                  <small>{J.private}</small>
                </>
              )}

              {step === 'plan' && (
                <div class="cr-plans">
                  {PLANS.map((p) => (
                    <label key={p}>
                      <input type="radio" name="plan" checked={contact.wants === p} onChange={() => setContact({ ...contact, wants: p })} />
                      <strong>{listingsText.plans[p].name}</strong>
                      <b>{price(p)}</b>
                      <span>{listingsText.plans[p].text}</span>
                    </label>
                  ))}
                  <small>
                    {J.planNote} {J.rules}
                  </small>
                </div>
              )}
            </fieldset>
            <input ref={trap} class="hm-sr" type="text" name="website2" tabIndex={-1} autocomplete="off" aria-label={J.trap} aria-hidden="true" />

            <p class="cr-note" role="status">
              {note || (state === 'failed' || state === 'blocked' ? J[state] : tried && missing.length ? `${T.missing} ${missing.join(', ')}` : step === 'plan' && !missing.length ? (photo ? T.ready : `${T.ready} (${T.noPhoto})`) : '')}
            </p>
            <div class="cr-turn">
              <button type="button" class="hm-btn hm-btn--black" disabled={!at} aria-label={T.back} onClick={() => setAt(at - 1)}>
                <Icon id="undo" />
              </button>
              <button type="submit" class="hm-btn hm-btn--brand" disabled={state === 'sending'}>
                {step === 'plan' ? (state === 'sending' ? J.sending : T.publish) : T.next}
              </button>
            </div>
            <div class="cr-ways">
              <button type="button" class="cr-plain" onClick={keep}>
                {T.draft}
              </button>
              <a class="cr-plain" href="/business">
                {T.mine}
              </a>
            </div>
            {services.directory.mode === 'device' && <small>{J.device}</small>}
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
