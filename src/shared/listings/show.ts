/** Places of the guide, feasts and listings of businesses, made into the same kind of card. */
import { assets } from '@/config/assets';
import { photoCredits } from '@/config/credits';
import { directory } from '@/config/directory';
import { explore, feasts, places, type MomentId } from '@/config/explore';
import { guide } from '@/config/guide';
import { home } from '@/config/home';
import { eats } from '@/config/strings/eats';
import { exploreText as T } from '@/config/strings/explore';
import { facts, type Facts } from '@/config/strings/facts';
import { guideText } from '@/config/strings/guide';
import { daysTo, next, type When } from '@/core/events/calendar';
import { planOn, ranked } from '@/core/listings/rank';
import { deal, type Shelf, type Thing } from '@/core/listings/shelf';
import type { Category, Listing, Plan } from '@/core/listings/types';
import type { Visit } from '@/core/listings/week';

export interface Item extends Thing, Visit {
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
  /** Its place in the ranking of its group; 0 = it is not in one. */
  rank: number;
  /** More pictures of it. */
  gallery: readonly string[];
  /** Dishes and what they cost. */
  menu: readonly (readonly [string, string])[];
  /** The key of its picture: it says who took it. */
  credit: string;
  /** The picture shows something like it, not the place itself. */
  reference: boolean;
  /** What is practical about it; only what is known. */
  facts: Facts;
  /** What to look up on the map. */
  query: string;
  /** Under a roof. */
  indoor: boolean;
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

const shelfOf = (category: Category): Shelf => (category === 'see' || category === 'eat' ? category : 'more');

const known = (all: Facts): Facts => Object.fromEntries(Object.entries(all).filter(([, v]) => v));

/** What most things are not. */
const plain = { moments: [], free: false, family: false, trip: false, far: false, tastes: [], from: 0, closed: [], meal: false, rank: 0, gallery: [], menu: [], credit: '', reference: false, day: '', indoor: false } as const;

export function fromListing(l: Listing, today: string): Item {
  const event = l.kind === 'event';
  const photo = listingPhoto(l.photo);
  const plan = planOn(l, today);
  return {
    ...plain,
    id: l.id,
    name: l.name,
    category: l.category,
    shelves: event ? ['fest', shelfOf(l.category)] : [shelfOf(l.category)],
    kind: event ? T.kinds.event : T.kinds[l.category],
    short: l.short,
    story: l.story,
    photo,
    gallery: l.gallery.map(listingPhoto).filter(Boolean),
    tile: tiles[l.category],
    tall: assets.tall[l.photo] ?? photo,
    focus: guide.focus[l.photo],
    plan,
    own: l.id in own,
    guest: plan !== 'free' || l.id in own,
    sample: l.sample,
    stars: l.stars,
    meal: l.category === 'eat',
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
const ours = { ...plain, plan: 'free', own: false, guest: false, sample: false, stars: 0, address: '', chat: '', site: '', listed: false } as const;
const { alma } = guideText;

const ranking = Object.keys(places).filter((k) => !places[k]!.trip);

/** The places and the trips of the guide. */
export const guidePlaces: Item[] = [...alma.places, ...alma.trips].flatMap((p) => {
  const info = places[p.photo];
  if (!info) return [];
  const [first] = p.text.split(/(?<=\.) /);
  const tags: readonly string[] = p.in;
  const photo = assets.listings[p.photo]!;
  return [
    {
      ...ours,
      id: p.photo,
      name: p.name,
      category: info.category,
      shelves: [info.trip ? ('trip' as const) : shelfOf(info.category)],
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
      from: info.from ?? 0,
      closed: info.closed ?? [],
      rank: ranking.indexOf(p.photo) + 1,
      indoor: !!info.indoor,
      credit: p.photo,
      facts: { ...(tags.includes('free') ? { price: T.free } : tags.includes('paid') ? { price: T.card.paid } : {}), ...facts[p.photo] },
      query: info.query,
    },
  ];
});

/** Where to eat, in the order of the ranking. */
export const eatPlaces: Item[] = eats.map((e, i) => ({
  ...ours,
  id: e.id,
  name: e.name,
  category: 'eat',
  shelves: ['eat'],
  kind: e.kind,
  short: e.text.split(/(?<=\.) /)[0]!,
  story: e.text,
  photo: assets.listings[e.photo] ?? '',
  tile: tiles.eat,
  tall: assets.listings[e.photo] ?? '',
  moments: e.moments,
  far: !!e.far,
  tastes: e.tastes,
  from: e.from ?? 0,
  closed: e.closed ?? [],
  meal: true,
  rank: i + 1,
  indoor: true,
  menu: e.menu ?? [],
  credit: e.photo,
  reference: !e.real,
  address: e.address,
  facts: known({ hours: e.hours, price: e.price, tip: e.tip }),
  query: e.query,
}));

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
      credit: f.photo ?? '',
      trip: !!f.trip,
      facts: facts[f.id] ?? {},
      day: next(f.when, today),
      query: f.query ?? '',
    };
  });

/** Everything there is to do: who pays goes first, then what suits this moment, then the rest and the feasts. */
export function everything(listings: readonly Listing[], today: string, moment: MomentId): Item[] {
  const items = ranked(listings, today).map((l) => fromListing(l, today));
  const suits = (i: Item) => Number(i.moments.includes(moment));
  const now = (list: readonly Item[]) => [...list].sort((a, b) => suits(b) - suits(a));
  // two to see, one to eat
  return [...items.filter((i) => i.plan !== 'free'), ...deal(now(guidePlaces), now(eatPlaces), 3), ...items.filter((i) => i.plan === 'free'), ...yearly(today)];
}

/** The ranking of a group, from the first one down. */
export const rankingOf = (group: 'see' | 'eat'): Item[] => (group === 'see' ? guidePlaces.filter((p) => p.rank).sort((a, b) => a.rank - b.rank) : eatPlaces);

/** Who took the picture and where it came from, when it is not ours. */
export const creditOf = (item: Pick<Item, 'credit'>) => photoCredits[item.credit];

export function howLong(day: string, today: string): string {
  const n = daysTo(day, today);
  return n <= 0 ? T.agenda.today : n === 1 ? T.agenda.tomorrow : T.agenda.left(n);
}

export const mapUrl = (query: string): string => home.map + encodeURIComponent(query);

/** 25 dic: a day as the cards and the route write it. */
export const dayName = (day: string): string => `${Number(day.slice(8))} ${T.agenda.months[Number(day.slice(5, 7)) - 1]}`;
