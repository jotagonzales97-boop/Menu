import { day, digits, webLink } from './parse';
import { changes } from './asks';
import type { Ask, Contact, Listing } from './types';

export type Field = 'name' | 'short' | 'address' | 'whatsapp' | 'link' | 'day' | 'person' | 'phone' | 'note';
export type Problem = 'missing' | 'same' | 'short' | 'phone' | 'link' | 'past';
export type Problems = Partial<Record<Field, Problem>>;

const isPhone = (v: string) => digits(v).length >= 8;

/** What has to be fixed before a listing can be sent; empty = all good. */
export function check(l: Listing, c: Contact, today: string): Problems {
  const out: Problems = {};
  if (!l.name.trim()) out.name = 'missing';
  if (!l.short.trim()) out.short = 'missing';
  else if (l.short.trim().length < 15) out.short = 'short';
  if (!l.address.trim()) out.address = 'missing';
  if (l.whatsapp && !isPhone(l.whatsapp)) out.whatsapp = 'phone';
  if (l.link.trim() && !webLink(l.link)) out.link = 'link';
  if (l.kind === 'event') {
    if (!day(l.day)) out.day = 'missing';
    else if (l.day < today) out.day = 'past';
  }
  if (!c.person.trim()) out.person = 'missing';
  if (!isPhone(c.phone)) out.phone = 'phone';
  return out;
}

/** What has to be fixed before a request can be sent. Whoever reports a problem may stay anonymous. */
export function checkAsk(a: Ask, now: Listing, today: string): Problems {
  if (a.kind === 'report') return { ...(a.note.trim() ? {} : { note: 'missing' as const }), ...(a.phone && !isPhone(a.phone) ? { phone: 'phone' as const } : {}) };
  const who = { person: a.person, phone: a.phone, wants: now.plan };
  const { person, phone, ...rest } = check(a.proposal ?? now, who, today);
  const own = { ...(person && { person }), ...(phone && { phone }) };
  if (a.kind === 'remove') return own;
  return { ...rest, ...own, ...(a.proposal && !changes(now, a.proposal).length && !a.note.trim() ? { note: 'same' as const } : {}) };
}

/** A Bolivian mobile typed without its country code gets it. */
export const withCountry = (v: string, code: string): string => {
  const d = digits(v);
  return d.length === 8 ? code + d : d;
};
