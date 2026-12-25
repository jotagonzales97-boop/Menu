import { parseContact, parseEntries, parseListings } from '@/core/listings/parse';
import type { Desk, Directory, Entry, Listing, Tracked } from '@/core/listings/types';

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

/** Columns have names with an underscore; the rest are the same on both sides. */
const toRow = ({ planUntil, createdAt, ...l }: Listing): Row => ({ ...l, day: l.day || null, plan_until: planUntil || null, created_at: createdAt || null });
const fromRow = (r: Row): Row => ({ ...r, planUntil: r.plan_until, createdAt: r.created_at });

/** The directory on Supabase, spoken to with plain requests (its library weighs more than this whole page). */
export function createServerDirectory(o: Options): Directory & Desk {
  const counts: Record<string, Record<Tracked, number>> = {};

  const token = (): string => {
    try {
      const s = JSON.parse(o.session.getItem(o.sessionKey) ?? 'null') as { token?: string; until?: number } | null;
      return s?.token && (s.until ?? 0) > o.now() ? s.token : '';
    } catch {
      return '';
    }
  };

  async function call(path: string, init: RequestInit & { as?: string } = {}): Promise<unknown> {
    const res = await o.fetch(`${o.url}${path}`, {
      ...init,
      headers: { apikey: o.key, Authorization: `Bearer ${init.as || o.key}`, 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) },
    });
    if (res.status === 401 && init.as) o.session.removeItem(o.sessionKey);
    if (!res.ok) throw new Error(`directory ${res.status}`);
    const body = await res.text();
    return body ? JSON.parse(body) : null;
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
    track(id, what) {
      (counts[id] ??= { views: 0, clicks: 0 })[what]++;
      if (Object.keys(counts).length > 1 || counts[id].views + counts[id].clicks > 1) return;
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
    locked: () => !token(),
    async signIn(email, password) {
      try {
        const s = (await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) })) as { access_token: string; expires_in: number };
        // anyone may hold an account; only the team gets a true here
        if ((await call('/rest/v1/rpc/is_admin', { method: 'POST', body: '{}', as: s.access_token })) !== true) return false;
        o.session.setItem(o.sessionKey, JSON.stringify({ token: s.access_token, until: o.now() + s.expires_in * 1000 }));
        return true;
      } catch {
        return false;
      }
    },
    signOut: () => o.session.removeItem(o.sessionKey),
    async all() {
      const rows = (await call('/rest/v1/listings?select=*,listing_private(*)&order=created_at.desc', { as: token() })) as Row[];
      return parseEntries(
        rows.map((r) => {
          const inner = (Array.isArray(r.listing_private) ? r.listing_private[0] : r.listing_private) as Row | undefined;
          return { listing: fromRow(r), contact: parseContact(inner), views: inner?.views, clicks: inner?.clicks };
        }),
      );
    },
    async save({ listing, contact }: Entry) {
      const as = token();
      const headers = { Prefer: 'resolution=merge-duplicates,return=minimal' };
      const l = await store(listing, as);
      await call('/rest/v1/listings', { method: 'POST', body: JSON.stringify(toRow(l)), headers, as });
      // the counters are left out: they are only ever written by the visits
      await call('/rest/v1/listing_private', { method: 'POST', body: JSON.stringify({ listing_id: l.id, ...contact }), headers, as });
    },
    remove: async (id) => void (await call(`/rest/v1/listings?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', as: token() })),
  };
}
