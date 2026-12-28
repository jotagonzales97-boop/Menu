import type { TargetedEvent } from 'preact';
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
import { draft, resume } from '@/shared/listings/draft';
import { Register } from '@/shared/listings/Register';
import { Icon } from '@/shared/listings/Icon';
import { dayName, listingPhoto } from '@/shared/listings/show';
import { shrinkPhoto } from '@/shared/photo';
import './create.css';

const T = listingsText.create;
const J = listingsText.join;
const F = listingsText.form;
const extras = ['price', 'lasts', 'whatsapp', 'link', 'story'] as const;
type Extra = (typeof extras)[number];

const price = (plan: (typeof PLANS)[number]): string => {
  if (plan === 'free') return listingsText.plans.free.price;
  const cents = cfg.monthly[plan];
  return cents ? `${formatUsd(cents, listingsText.currency)} ${listingsText.month}` : listingsText.ask;
};

/** First the business registers; its card comes after. */
export function Create() {
  const [account, setAccount] = useState(() => services.host.account());
  usePageTitle(T.page);
  if (account) return <Card />;
  return (
    <div class="hm cr">
      <Header current="/join" />
      <main>
        <Register host={services.host} server={services.directory.mode === 'server'} onIn={() => (setAccount(services.host.account()), scrollTo(0, 0))} />
      </main>
      <Footer />
    </div>
  );
}

/**
 * A business, or whoever holds an event, makes its invitation: the photo first and big, seen through a portal of the
 * city, and everything else written onto it as it is typed. It can stay as a draft in their profile, or be sent.
 */
function Card() {
  const [{ today }] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  // coming from the invitation with a business name typed, it is a business; otherwise an event
  const fresh = (): Listing => ({ ...blank(crypto.randomUUID(), today), kind: draft.value.name ? 'business' : 'event', ...draft.value });
  const [listing, setListing] = useState<Listing>(() => ({ ...fresh(), ...resume.value }));
  const [contact, setContact] = useState<Contact>(() => {
    const me = services.host.account();
    return { person: me?.name ?? '', phone: me?.phone ?? '', wants: 'free' };
  });
  const [open, setOpen] = useState<readonly Extra[]>(() => extras.filter((k) => listing[k]));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'filling' | 'sending' | 'failed' | 'blocked' | 'done'>('filling');
  const opened = useRef(Date.now());
  const trap = useRef<HTMLInputElement>(null);

  useEffect(() => {
    resume.value = null;
  }, []);

  const event = listing.kind === 'event';
  const problems = check(listing, contact, today);
  const wrong = (f: Field) => tried && !!problems[f];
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
    if (!services.host.account() && services.directory.mode === 'device') await services.host.enter({ name: contact.person.trim(), phone: contact.phone });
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
  const send = async (e: Event) => {
    e.preventDefault();
    if (Object.keys(problems).length) {
      setTried(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.cr .is-wrong input')?.focus());
      return;
    }
    // filled in by a program: it is told all is well and nothing is kept
    if (trap.current!.value || Date.now() - opened.current < cfg.minFillMs) return setState('done');
    setState('sending');
    try {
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
          <form class="cr-form hm-wrap" noValidate onSubmit={send}>
            <div class="cr-side">
              <div class="cr-cover">
                <label class={`cr-cover__pick${photo ? ' has-photo' : ''}`}>
                  <Portal stone="clasico" width={1}>
                    {photo ? <img src={photo} alt="" /> : <img class="cr-cover__mark" src={event ? assets.doorMarks.alma : assets.doorMarks.cocina} alt="" />}
                  </Portal>
                  <span class="cr-cover__words">
                    <strong>{busy ? T.photoBusy : photo ? T.photoChange : event ? T.photoEvent : T.photoBusiness}</strong>
                    {!photo && <small>{T.photoHint}</small>}
                  </span>
                  <input class="hm-sr" type="file" accept="image/*" multiple onChange={picked(true)} />
                </label>
                {photo && (
                  <button type="button" class="cr-cover__drop" onClick={() => change({ photo: '' })}>
                    {T.photoRemove}
                  </button>
                )}
              </div>
              <div class="cr-more" role="group" aria-label={T.more}>
                {listing.gallery.map((g, i) => (
                  <button key={i} type="button" aria-label={T.moreRemove(i + 1)} onClick={() => change({ gallery: listing.gallery.filter((_, n) => n !== i) })}>
                    <img src={g} alt="" />
                    <Icon id="skip" />
                  </button>
                ))}
                {listing.gallery.length < MORE_PHOTOS && (
                  <label>
                    <b aria-hidden="true">+</b>
                    {T.moreAdd}
                    <input class="hm-sr" type="file" accept="image/*" multiple onChange={picked(false)} />
                  </label>
                )}
              </div>
              <p class="cr-card">
                <strong>{listing.name || (event ? T.titleEvent : T.titleBusiness)}</strong>
                {when && <span>{when}</span>}
                {listing.address && <span>{listing.address}</span>}
              </p>
            </div>

            <div class="cr-fields">
              <div class="cr-kind" role="group" aria-label={F.kind}>
                {(['event', 'business'] as const).map((k) => (
                  <button key={k} type="button" class={k === listing.kind ? 'is-on' : ''} aria-pressed={k === listing.kind} onClick={() => change({ kind: k, day: k === 'event' ? listing.day : '', hours: '' })}>
                    {T.kinds[k]}
                  </button>
                ))}
              </div>
              {services.directory.mode === 'device' && <p class="cr-test">{J.device}</p>}

              <label class={`cr-title${wrong('name') ? ' is-wrong' : ''}`}>
                <span class="hm-sr">{event ? T.titleEvent : T.titleBusiness}</span>
                <input type="text" maxLength={LIMITS.name} value={listing.name} placeholder={event ? T.titleEvent : T.titleBusiness} onInput={put('name')} />
              </label>
              <label class={`cr-row${wrong('short') ? ' is-wrong' : ''}`}>
                <b>{T.line}</b>
                <input type="text" maxLength={LIMITS.short} value={listing.short} placeholder={F.shortPlaceholder} onInput={put('short')} />
                {wrong('short') && <em role="alert">{F.problems[problems.short!]}</em>}
              </label>

              {event ? (
                <div class={`cr-row cr-row--two${wrong('day') ? ' is-wrong' : ''}`}>
                  <label>
                    <b>{T.date}</b>
                    <input type="date" min={today} value={listing.day} onInput={put('day')} />
                  </label>
                  <label>
                    <b>{T.time}</b>
                    <input type="time" value={listing.hours} onInput={put('hours')} />
                  </label>
                  {wrong('day') && <em role="alert">{F.problems[problems.day!]}</em>}
                </div>
              ) : (
                <label class="cr-row">
                  <b>{T.hours}</b>
                  <input type="text" maxLength={LIMITS.hours} value={listing.hours} placeholder={F.hoursPlaceholder} onInput={put('hours')} />
                </label>
              )}

              <label class={`cr-row${wrong('address') ? ' is-wrong' : ''}`}>
                <b>
                  <Icon id="pin" /> {T.where}
                </b>
                <input type="text" autocomplete="street-address" maxLength={LIMITS.address} value={listing.address} placeholder={F.addressPlaceholder} onInput={put('address')} />
                <small>{T.mapNote}</small>
              </label>

              <fieldset class="cr-set">
                <legend>{T.what}</legend>
                <div class="cr-chips">
                  {CATEGORIES.map((c) => (
                    <button key={c} type="button" class={c === listing.category ? 'is-on' : ''} aria-pressed={c === listing.category} onClick={() => change({ category: c })}>
                      {exploreText.categories[c]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset class="cr-set">
                <legend>{T.extras}</legend>
                <div class="cr-chips">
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
                      {open.includes(k) ? <Icon id="check" /> : <b aria-hidden="true">+</b>} {T.add[k]}
                    </button>
                  ))}
                </div>
                {open.includes('price') && (
                  <label class="cr-row">
                    <b>{F.price}</b>
                    <input type="text" maxLength={LIMITS.price} value={listing.price} placeholder={F.pricePlaceholder} onInput={put('price')} />
                  </label>
                )}
                {open.includes('lasts') && (
                  <label class="cr-row">
                    <b>{F.lasts}</b>
                    <input type="text" maxLength={LIMITS.lasts} value={listing.lasts} placeholder={F.lastsPlaceholder} onInput={put('lasts')} />
                  </label>
                )}
                {open.includes('whatsapp') && (
                  <label class={`cr-row${wrong('whatsapp') ? ' is-wrong' : ''}`}>
                    <b>{F.whatsapp}</b>
                    <input type="tel" inputMode="tel" maxLength={20} value={listing.whatsapp} placeholder={F.whatsappPlaceholder} onInput={put('whatsapp')} />
                  </label>
                )}
                {open.includes('link') && (
                  <label class={`cr-row${wrong('link') ? ' is-wrong' : ''}`}>
                    <b>{F.link}</b>
                    <input type="text" inputMode="url" autocapitalize="off" maxLength={LIMITS.link} value={listing.link} placeholder={F.linkPlaceholder} onInput={put('link')} />
                  </label>
                )}
                {open.includes('story') && (
                  <label class="cr-row">
                    <b>{F.story}</b>
                    <textarea rows={4} maxLength={LIMITS.story} value={listing.story} placeholder={F.storyPlaceholder} onInput={put('story')} />
                  </label>
                )}
              </fieldset>

              <fieldset class="cr-set">
                <legend>{T.who}</legend>
                <label class={`cr-row${wrong('person') ? ' is-wrong' : ''}`}>
                  <b>{J.person}</b>
                  <input type="text" autocomplete="name" maxLength={LIMITS.person} value={contact.person} onInput={(e) => {
                    const person = e.currentTarget.value;
                    setContact((c) => ({ ...c, person }));
                  }} />
                </label>
                <label class={`cr-row${wrong('phone') ? ' is-wrong' : ''}`}>
                  <b>{J.phone}</b>
                  <input type="tel" autocomplete="tel" maxLength={20} value={contact.phone} placeholder={F.whatsappPlaceholder} onInput={(e) => {
                    const phone = e.currentTarget.value;
                    setContact((c) => ({ ...c, phone }));
                  }} />
                </label>
                <small>{J.private}</small>
              </fieldset>

              <fieldset class="cr-set cr-plans">
                <legend>{J.plan}</legend>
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
              </fieldset>
              <input ref={trap} class="hm-sr" type="text" name="website2" tabIndex={-1} autocomplete="off" aria-label={J.trap} aria-hidden="true" />
              <a class="cr-mine" href="/business">
                {T.mine}
              </a>
            </div>

            <div class="cr-bar">
              <p role="status">
                {note || (state === 'failed' || state === 'blocked' ? J[state] : missing.length ? (tried ? `${T.missing} ${missing.join(', ')}` : T.start) : photo ? T.ready : `${T.ready} (${T.noPhoto})`)}
              </p>
              <button type="button" class="cr-bar__draft" onClick={keep}>
                {T.draft}
              </button>
              <button type="submit" class="cr-bar__send" disabled={state === 'sending'}>
                {state === 'sending' ? J.sending : T.publish}
              </button>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
