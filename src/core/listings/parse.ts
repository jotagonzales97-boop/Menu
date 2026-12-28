import { ANSWERS, ASKS, CATEGORIES, MORE_PHOTOS, PLANS, STATUSES, TOP, type Answer, type Ask, type Contact, type Entry, type Guest, type Listing } from './types';

type Raw = Record<string, unknown>;

/** Longest text each field keeps. */
export const LIMITS = { name: 60, short: 110, story: 600, address: 120, whatsapp: 15, link: 200, hours: 80, price: 40, lasts: 40, person: 60, phone: 15, note: 300 } as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const oneOf = <T extends string>(list: readonly T[], v: unknown, otherwise: T): T => (list.includes(v as T) ? (v as T) : otherwise);
const upTo = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0);

/** A real day written yyyy-mm-dd, or empty. */
export const day = (v: unknown): string => (typeof v === 'string' && DAY.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v) ? v : '');

/** Only digits, as a chat link wants them. */
export const digits = (v: unknown): string => text(v, 40).replace(/\D/g, '').slice(0, LIMITS.whatsapp);

/** An https address, adding what people leave out; anything else (a script, another protocol) is dropped. */
export function webLink(v: unknown): string {
  const raw = text(v, LIMITS.link);
  if (!raw) return '';
  const full = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw.replace(/^http:/i, 'https:') : ['https:', raw].join('//');
  return /^https:\/\/[^\s/?#@"'<>]+\.[^\s"'<>@]{2,}$/i.test(full) ? full : '';
}

/** A picture of the site by its key, an https address or a picture as data. */
const picture = (v: unknown): string => (typeof v === 'string' && /^([a-z]{2,20}|https:\/\/[^\s"'<>()]+|data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+)$/i.test(v) ? v : '');

/** A listing from storage or the network: safe defaults, or null when it has no id or name. */
export function parseListing(raw: unknown): Listing | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Raw;
  const id = text(r.id, 60);
  const name = text(r.name, LIMITS.name);
  if (!id || !name) return null;
  const kind = r.kind === 'event' ? 'event' : 'business';
  return {
    id,
    kind,
    category: oneOf(CATEGORIES, r.category, 'do'),
    name,
    short: text(r.short, LIMITS.short),
    story: text(r.story, LIMITS.story),
    address: text(r.address, LIMITS.address),
    whatsapp: digits(r.whatsapp),
    link: webLink(r.link),
    hours: text(r.hours, LIMITS.hours),
    price: text(r.price, LIMITS.price),
    lasts: text(r.lasts, LIMITS.lasts),
    day: kind === 'event' ? day(r.day) : '',
    photo: picture(r.photo),
    gallery: Array.isArray(r.gallery) ? r.gallery.map(picture).filter(Boolean).slice(0, MORE_PHOTOS) : [],
    status: oneOf(STATUSES, r.status, 'pending'),
    plan: oneOf(PLANS, r.plan, 'free'),
    planUntil: day(r.planUntil),
    boost: upTo(r.boost, TOP),
    stars: upTo(r.stars, TOP),
    createdAt: day(r.createdAt),
    sample: r.sample === true,
  };
}

export const parseListings = (raw: unknown): Listing[] => (Array.isArray(raw) ? raw.map(parseListing).filter((l): l is Listing => l !== null) : []);

export function parseContact(raw: unknown): Contact {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Raw;
  return { person: text(r.person, LIMITS.person), phone: digits(r.phone), wants: oneOf(PLANS, r.wants, 'free') };
}

function parseAsk(raw: unknown): Ask | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Raw;
  const id = text(r.id, 60);
  if (!id) return null;
  return { id, kind: oneOf(ASKS, r.kind, 'report'), person: text(r.person, LIMITS.person), phone: digits(r.phone), note: text(r.note, LIMITS.note), proposal: parseListing(r.proposal), sentAt: day(r.sentAt) };
}

/** Answers as stored or sent; anything unexpected is left out. */
export function parseGuests(raw: unknown): Guest[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((g: Raw | null) => (g && ANSWERS.includes(g.answer as Answer) ? [{ name: text(g.name, LIMITS.person), answer: g.answer as Answer }] : []));
}

/** A listing nobody has asked anything about yet. */
export const entryOf = (listing: Listing, contact: Contact = parseContact(null)): Entry => ({ listing, contact, note: '', asks: [], views: 0, clicks: 0, saves: 0 });

export function parseEntries(raw: unknown): Entry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r: Raw | null) => {
    const listing = parseListing(r?.listing);
    if (!listing) return [];
    const asks = Array.isArray(r!.asks) ? r!.asks.map(parseAsk).filter((a): a is Ask => a !== null) : [];
    return [{ ...entryOf(listing, parseContact(r!.contact)), note: text(r!.note, LIMITS.note), asks, views: upTo(r!.views, 1e9), clicks: upTo(r!.clicks, 1e9), saves: upTo(r!.saves, 1e9) }];
  });
}

/** An empty listing to fill in. */
export const blank = (id: string, today: string): Listing => ({ ...parseListing({ id, name: '-' })!, name: '', createdAt: today });
