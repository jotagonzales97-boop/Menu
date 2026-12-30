import { isBlocked } from '@/core/listings/asks';
import { withCountry } from '@/core/listings/check';
import { entryOf, parseEntries, parseGuests, parseListings } from '@/core/listings/parse';
import { BLOCKED, type Account, type Answer, type Desk, type Directory, type Entry, type Host, type Rsvps } from '@/core/listings/types';

interface Options {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  key: string;
  /** Who is signed in here, and what this visitor answered. */
  accountKey: string;
  answersKey: string;
  countryCode: string;
  /** What there is before anything is added: the houses of the brand. */
  seed: unknown[];
}

/**
 * The directory kept in this browser, for as long as there is no server: everything works (sending, approving,
 * ranking, counting), but only on this device.
 */
export function createDeviceDirectory({ storage, key, accountKey, answersKey, countryCode, seed }: Options): Directory & Desk & Host & Rsvps {
  const read = (): Entry[] => {
    let raw: unknown = null;
    try {
      raw = JSON.parse(storage.getItem(key) ?? 'null');
    } catch {
      // unreadable: start again from the seed
    }
    if (Array.isArray(raw)) return parseEntries(raw);
    return parseListings(seed).map((l) => entryOf(l));
  };
  const write = (entries: Entry[]) => storage.setItem(key, JSON.stringify(entries));
  const welcome = (phone: string) => {
    if (isBlocked(read(), phone)) throw new Error(BLOCKED);
  };
  const stored = (at: string): unknown => {
    try {
      return JSON.parse(storage.getItem(at) ?? 'null');
    } catch {
      return null;
    }
  };
  const account = (): Account | null => {
    const a = stored(accountKey) as Partial<Account> | null;
    return a && typeof a.name === 'string' && typeof a.phone === 'string' && a.phone ? { name: a.name, phone: a.phone, ...(typeof a.business === 'string' && a.business ? { business: a.business } : {}) } : null;
  };
  /** A listing is of whoever left their phone with it. */
  const isOf = (e: Entry, a: Account | null) => !!a && e.contact.phone === withCountry(a.phone, countryCode);
  const answers = (): Record<string, { answer: Answer; name: string }> => {
    const all = stored(answersKey);
    return all && typeof all === 'object' ? (all as Record<string, { answer: Answer; name: string }>) : {};
  };
  const guestsOf = (subject: string) => parseGuests([answers()[subject]]);

  return {
    mode: 'device',
    live: async () => read().map((e) => e.listing).filter((l) => l.status === 'live'),
    async submit(listing, contact) {
      welcome(contact.phone);
      // what was a draft is now sent: it does not stay twice
      write([entryOf({ ...listing, status: 'pending', plan: 'free', planUntil: '', boost: 0, stars: 0 }, contact), ...read().filter((e) => e.listing.id !== listing.id || e.listing.status !== 'draft')]);
    },
    async ask(id, ask) {
      welcome(ask.phone);
      write(read().map((e) => (e.listing.id === id ? { ...e, asks: [...e.asks, ask] } : e)));
    },
    track(id, what) {
      try {
        write(read().map((e) => (e.listing.id === id ? { ...e, [what]: e[what] + 1 } : e)));
      } catch {
        // a full storage must not get in the visitor's way
      }
    },
    locked: () => false,
    account,
    // whoever is at this browser: there is nobody else to keep out of it
    signIn: async () => true,
    signOut: () => undefined,
    async enter({ name, phone, business }) {
      // coming back with the same phone keeps the business it registered
      const before = stored(accountKey) as Partial<Account> | null;
      const known = business || (before?.phone === phone ? before.business : '') || '';
      storage.setItem(accountKey, JSON.stringify({ name, phone, ...(known ? { business: known } : {}) }));
      return true;
    },
    leave: () => storage.setItem(accountKey, 'null'),
    mine: async () => {
      const me = account();
      return read()
        .filter((e) => isOf(e, me))
        .map((e) => e.listing);
    },
    async saveDraft(listing) {
      const me = account();
      if (!me) throw new Error('signed out');
      const contact = { person: me.name, phone: withCountry(me.phone, countryCode), wants: 'free' as const };
      write([entryOf({ ...listing, status: 'draft' }, contact), ...read().filter((e) => e.listing.id !== listing.id)]);
    },
    async numbers() {
      const me = account();
      return Object.fromEntries(
        read()
          .filter((e) => isOf(e, me))
          .map((e) => [e.listing.id, { views: e.views, clicks: e.clicks, saves: e.saves }]),
      );
    },
    async wantPlan(id, wants) {
      const me = account();
      write(read().map((e) => (e.listing.id === id && isOf(e, me) ? { ...e, contact: { ...e.contact, wants } } : e)));
    },
    removeDraft: async (id) => write(read().filter((e) => e.listing.id !== id || e.listing.status !== 'draft')),
    guests: async (subject) => guestsOf(subject),
    answerOf: (subject) => guestsOf(subject)[0]?.answer ?? null,
    async setAnswer(subject, answer, name) {
      const all = answers();
      if (answer) all[subject] = { answer, name };
      else delete all[subject];
      storage.setItem(answersKey, JSON.stringify(all));
    },
    going: async (subject) => guestsOf(subject).filter((g) => g.answer === 'yes').length,
    all: async () => read().filter((e) => e.listing.status !== 'draft'),
    async save(entry) {
      const entries = read();
      const at = entries.findIndex((e) => e.listing.id === entry.listing.id);
      if (at < 0) entries.unshift(entry);
      else entries[at] = entry;
      write(entries);
    },
    dismiss: async (id, askId) => write(read().map((e) => (e.listing.id === id ? { ...e, asks: e.asks.filter((a) => a.id !== askId) } : e))),
    remove: async ({ id }) => write(read().filter((e) => e.listing.id !== id)),
  };
}
