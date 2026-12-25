/** Places of the guide, feasts and listings of businesses, made into the same kind of card. */
import { assets } from '@/config/assets';
import { directory } from '@/config/directory';
import { explore, feasts, places, type MomentId } from '@/config/explore';
import { guide } from '@/config/guide';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { facts, type Facts } from '@/config/strings/facts';
import { guideText } from '@/config/strings/guide';
import { daysTo, next, type When } from '@/core/events/calendar';
import { planOn, ranked } from '@/core/listings/rank';
import type { Stop } from '@/core/listings/route';
import type { Thing } from '@/core/listings/shelf';
import type { Category, Listing, Plan } from '@/core/listings/types';

export interface Item extends Thing, Stop {
  id: string;
  category: Category;
  story: string;
  /** Address of the picture, or empty: then the woven creature in `tile` stands in for it. */
  photo: string;
  tile: string;
  /** Its cut for a tall card. */
  tall: string;
  focus?: string;
  plan: Plan;
  own: boolean;
  sample: boolean;
  stars: number;
  address: string;
  /** Too far to go on foot. */
  far: boolean;
  /** What is practical about it; only what is known. */
  facts: Facts;
  /** What to look up on the map. */
  query: string;
  chat: string;
  site: string;
  /** A listing of the directory: its visits are counted. */
  listed: boolean;
}

/** The woven creature of each category. */
const tiles: Record<Category, string> = {
  see: assets.doorMarks.alma,
  eat: assets.doorMarks.cocina,
  do: assets.doorMarks.alma,
  shop: assets.doorMarks.cronicas,
  sleep: assets.doorMarks.cronicas,
  learn: assets.doorMarks.carta,
};

const own: Record<string, string> = directory.own;

/** Picture of a listing: one of the site by its key, or its own. */
export const listingPhoto = (photo: string): string => assets.listings[photo] ?? (/^(https|data):/.test(photo) ? photo : '');

const known = (all: Facts): Facts => Object.fromEntries(Object.entries(all).filter(([, v]) => v));

export function fromListing(l: Listing, today: string): Item {
  const event = l.kind === 'event';
  const photo = listingPhoto(l.photo);
  const plan = planOn(l, today);
  return {
    id: l.id,
    name: l.name,
    category: l.category,
    shelves: event ? ['fest', l.category] : [l.category],
    kind: event ? T.kinds.event : T.kinds[l.category],
    short: l.short,
    story: l.story,
    photo,
    tile: tiles[l.category],
    tall: assets.tall[l.photo] ?? photo,
    focus: guide.focus[l.photo],
    plan,
    own: l.id in own,
    guest: plan !== 'free' || l.id in own,
    sample: l.sample,
    stars: l.stars,
    moments: [],
    free: false,
    family: false,
    trip: false,
    far: false,
    address: l.address,
    facts: known({ hours: l.hours, price: l.price, lasts: l.lasts }),
    day: l.day,
    query: l.address ? `${l.name}, ${l.address}` : '',
    chat: l.whatsapp ? `${explore.chat}${l.whatsapp}?text=${encodeURIComponent(T.card.hello(l.name))}` : '',
    site: own[l.id] ?? l.link,
    listed: true,
  };
}

/** What a place of the guide or a feast does not have: nobody pays for them and nobody answers for them. */
const ours = { plan: 'free', own: false, guest: false, sample: false, stars: 0, address: '', chat: '', site: '', listed: false } as const;
const { alma } = guideText;

/** The places and the trips of the guide. */
export const guidePlaces: Item[] = [...alma.places, ...alma.trips].flatMap((p) => {
  const info = places[p.photo];
  if (!info) return [];
  const [first] = p.text.split(/(?<=\.) /);
  const tags: readonly string[] = p.in;
  const photo = info.photo === false ? '' : assets.listings[p.photo]!;
  return [
    {
      ...ours,
      id: p.photo,
      name: p.name,
      category: info.category,
      shelves: [info.trip ? ('trip' as const) : info.category],
      kind: p.kind,
      short: first!,
      story: p.text,
      photo,
      tile: tiles[info.category],
      tall: photo && (assets.tall[p.photo] ?? photo),
      focus: guide.focus[p.photo],
      moments: info.moments,
      free: tags.includes('free'),
      family: tags.includes('family'),
      trip: !!info.trip,
      far: !!info.far,
      facts: { ...(tags.includes('free') ? { price: T.free } : tags.includes('paid') ? { price: T.card.paid } : {}), ...facts[p.photo] },
      day: '',
      query: info.query,
    },
  ];
});

interface Feast {
  id: keyof typeof T.agenda.feasts;
  when: When;
  query?: string;
  trip?: boolean;
  photo?: string;
  mark?: keyof typeof assets.doorMarks;
}

/** The feasts of the year, each on the next day it falls on. */
const yearly = (today: string): Item[] =>
  (feasts as readonly Feast[]).map((f) => {
    const { name, text } = T.agenda.feasts[f.id];
    const photo = f.photo ? assets.listings[f.photo]! : '';
    return {
      ...ours,
      id: f.id,
      name,
      category: 'do',
      shelves: ['fest'],
      kind: T.kinds.feast,
      short: text,
      story: `${text} ${T.agenda.check}`,
      photo,
      tile: assets.doorMarks[f.mark ?? 'alma'],
      tall: photo && (assets.tall[f.photo!] ?? photo),
      focus: f.photo && guide.focus[f.photo],
      moments: [],
      free: false,
      family: false,
      trip: !!f.trip,
      far: false,
      facts: facts[f.id] ?? {},
      day: next(f.when, today),
      query: f.query ?? '',
    };
  });

/** Everything there is to do: who pays goes first, then what suits this moment, then the rest and the feasts. */
export function everything(listings: readonly Listing[], today: string, moment: MomentId): Item[] {
  const items = ranked(listings, today).map((l) => fromListing(l, today));
  const suits = (i: Item) => Number(i.moments.includes(moment));
  return [...items.filter((i) => i.plan !== 'free'), ...[...guidePlaces].sort((a, b) => suits(b) - suits(a)), ...items.filter((i) => i.plan === 'free'), ...yearly(today)];
}

export function howLong(day: string, today: string): string {
  const n = daysTo(day, today);
  return n <= 0 ? T.agenda.today : n === 1 ? T.agenda.tomorrow : T.agenda.left(n);
}

export const mapUrl = (query: string): string => home.map + encodeURIComponent(query);

/** 25 dic: a day as the cards and the route write it. */
export const dayName = (day: string): string => `${Number(day.slice(8))} ${T.agenda.months[Number(day.slice(5, 7)) - 1]}`;
