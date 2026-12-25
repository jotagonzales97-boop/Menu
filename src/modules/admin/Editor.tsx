import { useState } from 'preact/hooks';
import { directory as cfg } from '@/config/directory';
import { explore } from '@/config/explore';
import { exploreText } from '@/config/strings/explore';
import { listingsText } from '@/config/strings/listings';
import { check, withCountry } from '@/core/listings/check';
import { amended } from '@/core/listings/asks';
import { LIMITS, webLink } from '@/core/listings/parse';
import { placeOf, planOn, reach } from '@/core/listings/rank';
import { PLANS, type Ask, type Entry, type Listing, type Status } from '@/core/listings/types';
import { addDays } from '@/core/lodging/quote';
import { Photo } from '@/shared/listings/Card';
import { AboutFields, Choice, WhereFields } from '@/shared/listings/Fields';
import { fromListing } from '@/shared/listings/show';
import { AskCard } from './AskCard';

const T = listingsText.admin;

interface Props {
  entry: Entry;
  /** Every listing, to tell in which place this one shows. */
  all: Listing[];
  isNew: boolean;
  today: string;
  /** `solved`: the request that is closed by saving. */
  onSave: (entry: Entry, solved?: Ask) => Promise<void>;
  onRemove: (listing: Listing) => Promise<void>;
  onBack: () => void;
}

/** One listing: approve it, choose how much it is seen, read its numbers and correct its words. */
export function Editor({ entry, all, isNew, today, onSave, onRemove, onBack }: Props) {
  const [l, setListing] = useState(entry.listing);
  const [tried, setTried] = useState(false);
  const [sure, setSure] = useState(false);
  const [state, setState] = useState<'' | 'busy' | 'saved' | 'failed'>('');
  const [note, setNote] = useState(entry.note);
  const { contact, views, clicks, saves } = entry;

  const change = (part: Partial<Listing>) => {
    setListing({ ...l, ...part });
    setState('');
  };
  // the team may publish without knowing who is behind it
  const problems = check(l, { person: '-', phone: '00000000', wants: 'free' }, today);
  const bad = Object.keys(problems).length > 0;

  const act = async (what: () => Promise<void>) => {
    setState('busy');
    try {
      await what();
      setState('saved');
    } catch {
      setState('failed');
    }
  };
  const save = (status: Status = l.status) => {
    if (bad && status === 'live') return setTried(true);
    const listing = { ...l, status, whatsapp: withCountry(l.whatsapp, cfg.countryCode), link: webLink(l.link) };
    setListing(listing);
    void act(() => onSave({ ...entry, note, listing }));
  };
  /** Closes a request, doing what it asks for or not. Only that is saved, not what is half written below. */
  const answer = (ask: Ask, yes: boolean) => {
    const now = entry.listing;
    const listing = !yes || ask.kind === 'report' ? now : ask.kind === 'remove' ? { ...now, status: 'paused' as const } : ask.proposal ? amended(now, ask.proposal) : now;
    setListing(listing);
    void act(() => onSave({ ...entry, listing }, ask));
  };

  // as it would show with what is on screen, saved or not
  const trial = { ...l, status: 'live' as const };
  const place = placeOf([...all.filter((o) => o.id !== l.id), l.status === 'pending' ? trial : l], l.id, today);
  const plan = planOn(l, today);
  const options = (names: readonly string[]) => names.map((n, i) => [i, n] as const);
  const verdicts = (['live', 'paused', 'blocked'] as const).filter((s) => s !== l.status && !(isNew && s !== 'live'));

  return (
    <section class="ad-edit" aria-label={l.name || T.fresh}>
      <button type="button" class="ad-back" onClick={onBack}>
        {T.back}
      </button>
      <header>
        <Photo item={fromListing(l, today)} />
        <div>
          <small class={`ad-status ad-status--${l.status}`}>{T.status[l.status]}</small>
          <h2>{l.name || T.fresh}</h2>
          <p>
            {T.place(place, exploreText.categories[l.category])}
            {place > 0 && plan === 'cover' && ` ${T.onCover}`}
          </p>
        </div>
      </header>

      <div class="ad-verdict">
        {verdicts.map((s) => (
          <button key={s} type="button" class={`hm-btn hm-btn--${s === 'live' ? 'brand' : 'ghost'}`} disabled={state === 'busy'} onClick={() => save(s)}>
            {T.actions[s]}
          </button>
        ))}
        {!isNew && l.status !== 'pending' && (
          <button type="button" class="hm-btn hm-btn--black" disabled={state === 'busy'} onClick={() => save()}>
            {T.save}
          </button>
        )}
        <span role="status">{state === 'saved' ? T.saved : state === 'failed' ? T.saveError : ''}</span>
      </div>
      {!isNew && <p class="ad-means">{T.means[l.status]}</p>}

      {entry.asks.map((a) => (
        <AskCard key={a.id} ask={a} entry={entry} busy={state === 'busy'} onAnswer={(yes) => answer(a, yes)} />
      ))}

      {(contact.person || contact.phone) && (
        <p class="ad-contact">
          <strong>{contact.person}</strong> · {T.wants} {listingsText.plans[contact.wants].name}
          {contact.phone && (
            <a href={`${explore.chat}${contact.phone}?text=${encodeURIComponent(T.messages[entry.listing.status](l.name, `${location.origin}/join/${l.id}`))}`} target="_blank" rel="noopener">
              {T.write} {contact.phone}
            </a>
          )}
        </p>
      )}

      {!isNew && (
        <label class="ls-field ad-note">
          <span>{T.note}</span>
          <textarea rows={2} maxLength={LIMITS.note} value={note} onInput={(e) => setNote(e.currentTarget.value)} />
          <small>{T.noteHint}</small>
        </label>
      )}

      <h3>{T.visibility}</h3>
      <div class="ad-visibility">
        <div>
          <span>{T.plan}</span>
          <Choice label={T.plan} options={PLANS.map((p) => [p, listingsText.plans[p].name] as const)} value={l.plan} onPick={(p) => change({ plan: p, planUntil: p === 'free' ? '' : l.planUntil || addDays(today, cfg.terms[0]!) })} />
        </div>
        {l.plan !== 'free' && (
          <div>
            <label>
              <span>{T.until}</span>
              <input type="date" value={l.planUntil} onInput={(e) => change({ planUntil: e.currentTarget.value })} />
            </label>
            <div class="ad-terms">
              {cfg.terms.map((d) => (
                <button key={d} type="button" onClick={() => change({ planUntil: addDays(l.planUntil > today ? l.planUntil : today, d) })}>
                  {T.extend(d)}
                </button>
              ))}
            </div>
            {plan === 'free' && <em>{l.planUntil ? T.expired : T.needsDate}</em>}
          </div>
        )}
        <div>
          <span>{T.boost}</span>
          <Choice label={T.boost} options={options(T.levels)} value={l.boost} onPick={(boost) => change({ boost })} />
          <small>{T.boostHint}</small>
        </div>
        <div>
          <span>{T.stars}</span>
          <Choice label={T.stars} options={options([T.levels[0], ...exploreText.stars.slice(1)])} value={l.stars} onPick={(stars) => change({ stars })} />
          <small>{T.starsHint}</small>
        </div>
      </div>

      {!isNew && (
        <>
          <h3>{T.numbers}</h3>
          <dl class="ad-numbers">
            {(
              [
                [T.views, views],
                [T.clicks, clicks],
                [T.saves, saves],
                [T.reach, reach(views, clicks)],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <details open={isNew || (tried && bad)}>
        <summary>{T.details}</summary>
        <div class="ls-form">
          <AboutFields listing={l} problems={tried ? problems : {}} onChange={change} />
          <WhereFields listing={l} problems={tried ? problems : {}} onChange={change} />
        </div>
      </details>

      {!isNew && (
        <div class="ad-remove">
          {sure ? (
            <>
              <strong>{T.removeSure}</strong>
              <button type="button" onClick={() => void act(() => onRemove(entry.listing))}>
                {T.remove}
              </button>
              <button type="button" onClick={() => setSure(false)}>
                {T.keep}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setSure(true)}>
              {T.remove}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
