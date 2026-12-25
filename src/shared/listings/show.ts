/** Places of the guide and listings of businesses, made into the same kind of card. */
import { assets } from '@/config/assets';
import { directory } from '@/config/directory';
import { feasts, places, explore, type MomentId } from '@/config/explore';
import { guide } from '@/config/guide';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { guideText } from '@/config/strings/guide';
import { daysTo, next } from '@/core/events/calendar';
import { planOn, ranked } from '@/core/listings/rank';
import type { Category, Listing, Plan } from '@/core/listings/types';

export interface Item {
  id: string;
  name: string;
  category: Category;
  /** What it is, in a word or two. */
  kind: string;
  short: string;
  story: string;
  /** Address of the picture, or empty for the woven tile. */
  photo: string;
  focus?: string;
  plan: Plan;
  own: boolean;
  sample: boolean;
  stars: number;
  /** Best parts of the day; empty = any. */
  moments: readonly MomentId[];
  address: string;
  hours: string;
  day: string;
  /** What to look up on the map. */
  query: string;
  chat: string;
  site: string;
  /** A listing of the directory: its visits are counted. */
  listed: boolean;
}

const own: Record<string, string> = directory.own;

/** Picture of a listing: one of the site by its key, or its own. */
export const listingPhoto = (photo: string): string => assets.listings[photo] ?? (/^(https|data):/.test(photo) ? photo : '');

export function fromListing(l: Listing, today: string): Item {
  const event = l.kind === 'event';
  return {
    id: l.id,
    name: l.name,
    category: l.category,
    kind: event ? T.kinds.event : T.kinds[l.category],
    short: l.short,
    story: l.story,
    photo: listingPhoto(l.photo),
    plan: planOn(l, today),
    own: l.id in own,
    sample: l.sample,
    stars: l.stars,
    moments: [],
    address: l.address,
    hours: l.hours,
    day: l.day,
    query: l.address ? `${l.name}, ${l.address}` : '',
    chat: l.whatsapp ? `${explore.chat}${l.whatsapp}?text=${encodeURIComponent(T.card.hello(l.name))}` : '',
    site: own[l.id] ?? l.link,
    listed: true,
  };
}

const { alma } = guideText;

/** The places of the guide, which nobody pays for. */
export const guidePlaces: Item[] = [...alma.places, ...alma.trips].flatMap((p) => {
  const info = places[p.photo];
  if (!info) return [];
  const [first] = p.text.split(/(?<=\.) /);
  return [
    {
      id: p.photo,
      name: p.name,
      category: info.category,
      kind: p.kind,
      short: first!,
      story: p.text,
      photo: info.photo === false ? '' : assets.listings[p.photo]!,
      focus: guide.focus[p.photo],
      plan: 'free' as const,
      own: false,
      sample: false,
      stars: 0,
      moments: info.moments,
      address: '',
      hours: '',
      day: '',
      query: info.query,
      chat: '',
      site: '',
      listed: false,
    },
  ];
});

/** Everything there is to do: who pays goes first, then what suits this moment, then the rest. */
export function everything(listings: readonly Listing[], today: string, moment: MomentId): Item[] {
  const items = ranked(listings, today).map((l) => fromListing(l, today));
  const suits = (i: Item) => Number(i.moments.includes(moment));
  return [...items.filter((i) => i.plan !== 'free'), ...[...guidePlaces].sort((a, b) => suits(b) - suits(a)), ...items.filter((i) => i.plan === 'free')];
}

export interface DateRow {
  id: string;
  day: string;
  name: string;
  text: string;
  /** The event behind it, when a business sent it. */
  item?: Item;
}

/** The feasts of the year and the events that were sent, nearest first. */
export function agenda(listings: readonly Listing[], today: string): DateRow[] {
  const sent = ranked(listings, today)
    .filter((l) => l.kind === 'event')
    .map((l) => ({ id: l.id, day: l.day, name: l.name, text: l.short, item: fromListing(l, today) }));
  return [...feasts.map((f) => ({ id: f.id, day: next(f.when, today), ...T.agenda.feasts[f.id] })), ...sent].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

export function howLong(day: string, today: string): string {
  const n = daysTo(day, today);
  return n <= 0 ? T.agenda.today : n === 1 ? T.agenda.tomorrow : T.agenda.left(n);
}

export const mapUrl = (query: string): string => home.map + encodeURIComponent(query);
