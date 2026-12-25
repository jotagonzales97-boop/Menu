import { parseEntries, parseListings } from '@/core/listings/parse';
import { BLOCKED, type Desk, type Directory, type Entry, type Listing, type Tracked } from '@/core/listings/types';

interface Options {
  /** Address of the Supabase project and its public (anon) key; what it may do is decided by supabase/schema.sql. */
  url: string;
  key: string;
  bucket: string;
  /** Last known listings, for when there is no connection. */
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  cacheKey: string;
  /** Where the team's session lives: gone when the tab closes. */
  session: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  sessionKey: string;
  seed: unknown[];
  fetch: typeof fetch;
  now: () => number;
}

type Row = Record<string, unknown>;

interface Session {
  token: string;
  refresh: string;
  until: number;
}

/** What the sign-in answers. */
interface Granted {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

/** The pass is renewed when it has less than this left. */
const RENEW_MS = 120_000;

/** Columns have names with an underscore; the rest are the same on both sides. */
const toRow = ({ planUntil, createdAt, ...l }: Listing): Row => ({ ...l, day: l.day || null, plan_until: planUntil || null, created_at: createdAt || null });
const fromRow = (r: Row): Row => ({ ...r, planUntil: r.plan_until, createdAt: r.created_at });

/** The directory on Supabase, spoken to with plain requests (its library weighs more than this whole page). */
export function createServerDirectory(o: Options): Directory & Desk {
  const counts: Record<string, Record<Tracked, number>> = {};

  const session = (): Session | null => {
    try {
      const s = JSON.parse(o.session.getItem(o.sessionKey) ?? 'null') as Session | null;
      return s?.token ? s : null;
    } catch {
      return null;
    }
  };
  const keep = (s: Granted) => o.session.setItem(o.sessionKey, JSON.stringify({ token: s.access_token, refresh: s.refresh_token, until: o.now() + s.expires_in * 1000 }));

  async function call(path: string, init: RequestInit & { as?: string } = {}): Promise<unknown> {
    const res = await o.fetch(`${o.url}${path}`, {
      ...init,
      headers: { apikey: o.key, Authorization: `Bearer ${init.as || o.key}`, 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) },
    });
    if (res.status === 401 && init.as) o.session.removeItem(o.sessionKey);
    const body = await res.text();
    // the functions of the schema raise this very word
    if (!res.ok) throw new Error(body.includes(`"${BLOCKED}"`) ? BLOCKED : `directory ${res.status}`);
    return body ? JSON.parse(body) : null;
  }

  let renewing: Promise<string> | null = null;
  /** The pass of whoever is working in the panel, renewed shortly before it runs out so that nobody is thrown out halfway. */
  async function pass(): Promise<string> {
    const s = session();
    if (!s) throw new Error('signed out');
    if (s.until - o.now() > RENEW_MS) return s.token;
    renewing ??= call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) })
      .then((g) => {
        keep(g as Granted);
        return (g as Granted).access_token;
      })
      .catch((e: Error) => {
        if (s.until > o.now()) return s.token;
        // out only when it was refused, not for a moment without connection
        if (e.message.startsWith('directory 4')) o.session.removeItem(o.sessionKey);
        throw e;
      })
      .finally(() => (renewing = null));
    return renewing;
  }

  /** A picture sent as data goes to the picture store; what is kept is its address. */
  async function store(listing: Listing, as?: string): Promise<Listing> {
    if (!listing.photo.startsWith('data:')) return listing;
    const [head, data] = listing.photo.split(',') as [string, string];
    const type = head.slice(5, head.indexOf(';'));
    const path = `${listing.id}-${o.now()}.${type.split('/')[1]}`;
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    await call(`/storage/v1/object/${o.bucket}/${path}`, { method: 'POST', body: bytes, headers: { 'Content-Type': type }, as });
    return { ...listing, photo: `${o.url}/storage/v1/object/public/${o.bucket}/${path}` };
  }

  return {
    mode: 'server',
    async live() {
      try {
        const rows = (await call('/rest/v1/listings?status=eq.live&select=*')) as Row[];
        const list = parseListings(rows.map(fromRow));
        o.storage.setItem(o.cacheKey, JSON.stringify(list));
        return list;
      } catch {
        try {
          const kept = JSON.parse(o.storage.getItem(o.cacheKey) ?? 'null') as unknown;
          return parseListings(kept ?? o.seed);
        } catch {
          return parseListings(o.seed);
        }
      }
    },
    async submit(listing, contact) {
      const l = await store(listing);
      await call('/rest/v1/rpc/submit_listing', { method: 'POST', body: JSON.stringify({ listing: toRow(l), contact }) });
    },
    async ask(id, ask) {
      const proposal = ask.proposal && (await store(ask.proposal));
      await call('/rest/v1/rpc/ask_listing', { method: 'POST', body: JSON.stringify({ about: id, ask: { ...ask, proposal } }) });
    },
    track(id, what) {
      (counts[id] ??= { views: 0, clicks: 0, saves: 0 })[what]++;
      if (Object.keys(counts).length > 1 || counts[id].views + counts[id].clicks + counts[id].saves > 1) return;
      // one request when the visitor leaves or looks away, with everything counted until then
      const flush = () => {
        if (document.visibilityState !== 'hidden') return;
        document.removeEventListener('visibilitychange', flush);
        const body = JSON.stringify({ counts });
        for (const k of Object.keys(counts)) delete counts[k];
        void call('/rest/v1/rpc/track_listings', { method: 'POST', body, keepalive: true }).catch(() => undefined);
      };
      document.addEventListener('visibilitychange', flush);
    },
    locked: () => !session(),
    async signIn(email, password) {
      try {
        const s = (await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) })) as Granted;
        // anyone may hold an account; only the team gets a true here
        if ((await call('/rest/v1/rpc/is_admin', { method: 'POST', body: '{}', as: s.access_token })) !== true) return false;
        keep(s);
        return true;
      } catch {
        return false;
      }
    },
    signOut: () => o.session.removeItem(o.sessionKey),
    async all() {
      const rows = (await call('/rest/v1/listings?select=*,listing_private(*),listing_asks(*)&order=created_at.desc', { as: await pass() })) as Row[];
      return parseEntries(
        rows.map((r) => {
          const inner = (Array.isArray(r.listing_private) ? r.listing_private[0] : r.listing_private) as Row | undefined;
          const asks = ((r.listing_asks ?? []) as Row[]).map((a): Row => ({ ...a, sentAt: String(a.sent_at ?? '').slice(0, 10) })).sort((a, b) => (String(a.sentAt) < String(b.sentAt) ? -1 : 1));
          return { listing: fromRow(r), contact: inner, note: inner?.note, asks, views: inner?.views, clicks: inner?.clicks, saves: inner?.saves };
        }),
      );
    },
    async save({ listing, contact, note }: Entry) {
      const as = await pass();
      const headers = { Prefer: 'resolution=merge-duplicates,return=minimal' };
      const l = await store(listing, as);
      await call('/rest/v1/listings', { method: 'POST', body: JSON.stringify(toRow(l)), headers, as });
      // the counters are left out: they are only ever written by the visits
      await call('/rest/v1/listing_private', { method: 'POST', body: JSON.stringify({ listing_id: l.id, ...contact, note }), headers, as });
    },
    dismiss: async (_, askId) => void (await call(`/rest/v1/listing_asks?id=eq.${encodeURIComponent(askId)}`, { method: 'DELETE', as: await pass() })),
    async remove({ id, photo }) {
      const as = await pass();
      const ours = `${o.url}/storage/v1/object/public/${o.bucket}/`;
      // first the picture: once the listing is gone nobody would know it is there
      if (photo.startsWith(ours)) await call(`/storage/v1/object/${o.bucket}/${photo.slice(ours.length)}`, { method: 'DELETE', as });
      await call(`/rest/v1/listings?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', as });
    },
  };
}
