import { useState } from 'preact/hooks';
import type { ComponentChildren, TargetedEvent } from 'preact';
import { directory } from '@/config/directory';
import { exploreText } from '@/config/strings/explore';
import { listingsText } from '@/config/strings/listings';
import type { Field, Problems } from '@/core/listings/check';
import { LIMITS } from '@/core/listings/parse';
import { CATEGORIES, type Listing } from '@/core/listings/types';
import { shrinkPhoto } from '@/shared/photo';
import { listingPhoto } from './show';
import './listings.css';

const T = listingsText.form;

/** One question of a form: its name, its input and what is wrong with it. */
export function Ask({ label, optional, problem, wide, children }: { label: string; optional?: boolean; problem?: Problems[Field]; wide?: boolean; children: ComponentChildren }) {
  return (
    <label class={`ls-field${wide ? ' ls-field--wide' : ''}${problem ? ' is-wrong' : ''}`}>
      <span>
        {label} {optional && <i>{T.optional}</i>}
      </span>
      {children}
      {problem && (
        <em class="ls-field__problem" role="alert">
          {T.problems[problem]}
        </em>
      )}
    </label>
  );
}

/** A row of choices of which one is on. */
export function Choice<V extends string | number>({ label, options, value, onPick }: { label: string; options: readonly (readonly [V, string])[]; value: V; onPick: (v: V) => void }) {
  return (
    <div class="ls-choice" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} class={v === value ? 'is-on' : ''} onClick={() => onPick(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

interface Part {
  listing: Listing;
  problems: Problems;
  onChange: (part: Partial<Listing>) => void;
}

type Input = TargetedEvent<HTMLInputElement | HTMLTextAreaElement>;

/** What it is: name, category, words and photo. */
export function AboutFields({ listing: l, problems: p, onChange }: Part) {
  const [failed, setFailed] = useState(false);
  const event = l.kind === 'event';
  const put = (key: keyof Listing) => (e: Input) => onChange({ [key]: e.currentTarget.value });
  const pick = async (e: TargetedEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      onChange({ photo: await shrinkPhoto(file, directory.photo.side, directory.photo.maxChars) });
      setFailed(false);
    } catch {
      setFailed(true);
    }
    input.value = '';
  };
  const photo = listingPhoto(l.photo);
  return (
    <>
      <div class="ls-field ls-field--wide">
        <span>{T.kind}</span>
        <Choice label={T.kind} options={[['business', T.kinds.business], ['event', T.kinds.event]]} value={l.kind} onPick={(kind) => onChange({ kind, day: kind === 'event' ? l.day : '' })} />
      </div>
      <Ask label={T.name} problem={p.name} wide>
        <input type="text" maxLength={LIMITS.name} value={l.name} placeholder={event ? T.eventPlaceholder : T.namePlaceholder} onInput={put('name')} />
      </Ask>
      <div class="ls-field ls-field--wide">
        <span>{T.category}</span>
        <Choice label={T.category} options={CATEGORIES.map((c) => [c, exploreText.categories[c]] as const)} value={l.category} onPick={(category) => onChange({ category })} />
      </div>
      <Ask label={T.short} problem={p.short} wide>
        <input type="text" maxLength={LIMITS.short} value={l.short} placeholder={T.shortPlaceholder} onInput={put('short')} />
      </Ask>
      <Ask label={T.story} optional wide>
        <textarea rows={4} maxLength={LIMITS.story} value={l.story} placeholder={T.storyPlaceholder} onInput={put('story')} />
      </Ask>
      <div class="ls-field ls-field--wide">
        <span>
          {T.photo} <i>{T.optional}</i>
        </span>
        <div class="ls-upload">
          {photo && <img src={photo} alt="" />}
          <label>
            <input class="hm-sr" type="file" accept="image/*" onChange={pick} />
            {photo ? T.photoChange : T.photoPick}
          </label>
          {photo && (
            <button type="button" onClick={() => onChange({ photo: '' })}>
              {T.photoRemove}
            </button>
          )}
        </div>
        <small role={failed ? 'alert' : undefined}>{failed ? T.photoError : T.photoHint}</small>
      </div>
    </>
  );
}

/** Where and when: address, hours or date, chat and page. */
export function WhereFields({ listing: l, problems: p, onChange }: Part) {
  const event = l.kind === 'event';
  const put = (key: keyof Listing) => (e: Input) => onChange({ [key]: e.currentTarget.value });
  return (
    <>
      <Ask label={T.address} problem={p.address} wide>
        <input type="text" autocomplete="street-address" maxLength={LIMITS.address} value={l.address} placeholder={T.addressPlaceholder} onInput={put('address')} />
      </Ask>
      {event && (
        <Ask label={T.day} problem={p.day}>
          <input type="date" value={l.day} onInput={put('day')} />
        </Ask>
      )}
      <Ask label={T.hours} optional wide={!event}>
        <input type="text" maxLength={LIMITS.hours} value={l.hours} placeholder={event ? T.timePlaceholder : T.hoursPlaceholder} onInput={put('hours')} />
      </Ask>
      <Ask label={T.price} optional>
        <input type="text" maxLength={LIMITS.price} value={l.price} placeholder={T.pricePlaceholder} onInput={put('price')} />
      </Ask>
      <Ask label={T.lasts} optional>
        <input type="text" maxLength={LIMITS.lasts} value={l.lasts} placeholder={T.lastsPlaceholder} onInput={put('lasts')} />
      </Ask>
      <Ask label={T.whatsapp} optional problem={p.whatsapp}>
        <input type="tel" inputMode="tel" maxLength={20} value={l.whatsapp} placeholder={T.whatsappPlaceholder} onInput={put('whatsapp')} />
      </Ask>
      <Ask label={T.link} optional problem={p.link}>
        <input type="text" inputMode="url" autocapitalize="off" maxLength={LIMITS.link} value={l.link} placeholder={T.linkPlaceholder} onInput={put('link')} />
      </Ask>
    </>
  );
}
