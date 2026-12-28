/* What to recommend to someone who answered a few questions: what they like, what they want to spend, who they come with. */

export const LIKES = ['culture', 'food', 'nature', 'views', 'night', 'party'] as const;
export type Like = (typeof LIKES)[number];

export interface Answers {
  /** First time in the city: what nobody should miss goes up. */
  first: boolean;
  /** The most one thing may cost, in bolivianos; 0 = no limit. */
  budget: number;
  likes: readonly Like[];
  family: boolean;
}

export interface Advisable {
  id: string;
  /** Its place in the ranking; 0 = none. */
  rank: number;
  from: number;
  meal: boolean;
  family: boolean;
  day: string;
}

export type Reason = Like | 'first' | 'family' | 'free';

export interface Advice<T> {
  item: T;
  reasons: Reason[];
}

/** The head of the ranking: what a first visit should not miss. */
const MUST = 5;
/** Of those recommended, at most these are places to eat (all of them if food is the only thing asked). */
const MEALS = 2;

/**
 * The best `count` of the pool for these answers, each with why. Nothing over the budget; dates only if they asked for
 * feasts. `tagged`: which ids are of each liking.
 */
export function advise<T extends Advisable>(pool: readonly T[], a: Answers, tagged: Readonly<Record<Like, readonly string[]>>, count: number): Advice<T>[] {
  const onlyFood = a.likes.length === 1 && a.likes[0] === 'food';
  const scored = pool
    .filter((t) => (!a.budget || t.from <= a.budget) && (!t.day || a.likes.includes('party')))
    .map((item) => {
      const likes: Reason[] = a.likes.filter((l) => (l === 'food' ? item.meal : l === 'party' && item.day ? true : tagged[l].includes(item.id)));
      const first = a.first && item.rank > 0 && item.rank <= MUST;
      const family = a.family && item.family;
      const score = likes.length * 10 + (first ? 6 : 0) + (family ? 3 : 0) - (item.rank || MUST * 4) * 0.1;
      const reasons: Reason[] = [...likes, ...(first ? (['first'] as const) : []), ...(family ? (['family'] as const) : []), ...(a.budget && !item.from && !item.meal ? (['free'] as const) : [])];
      return { item, reasons, score };
    })
    .sort((x, y) => y.score - x.score);

  const out: Advice<T>[] = [];
  let meals = 0;
  for (const { item, reasons } of scored) {
    if (out.length >= count) break;
    if (item.meal && !onlyFood && meals >= MEALS) continue;
    if (item.meal) meals++;
    out.push({ item, reasons });
  }
  return out;
}

export type Asked = Record<Like | 'family' | 'free' | 'cheap', readonly string[]> & { cheapUpTo: number };

export interface Understood {
  answers: Answers;
  /** Only what costs nothing. */
  free: boolean;
  /** The words of the sentence that may be part of a name. */
  terms: string[];
}

const plain = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Reads a sentence by the words it has: what they like, who they come with, what they want to spend. */
export function understand(text: string, words: Asked): Understood {
  const said = ` ${plain(text).replace(/[^a-z0-9]+/g, ' ')} `;
  // the start of a word is enough, unless it is so short that it starts many others
  const has = (list: readonly string[]) => list.some((w) => said.includes(w.length > 3 ? ` ${w}` : ` ${w} `));
  const amount = /(?:bs|hasta|menos de|under)\s*(\d+)/.exec(said);
  const free = has(words.free);
  const budget = amount ? Number(amount[1]) : has(words.cheap) ? words.cheapUpTo : 0;
  return {
    answers: { first: false, budget, likes: LIKES.filter((l) => has(words[l])), family: has(words.family) },
    free,
    terms: said.split(' ').filter((w) => w.length > 3),
  };
}

/** What answers a sentence: first what is called like that, then what goes with what was said. Empty = not understood. */
export function reply<T extends Advisable & { name: string }>(pool: readonly T[], u: Understood, tagged: Readonly<Record<Like, readonly string[]>>, count: number): Advice<T>[] {
  const named = pool.filter((t) => u.terms.some((w) => plain(t.name).split(/[^a-z0-9]+/).includes(w)));
  const { answers, free } = u;
  const meant = answers.likes.length > 0 || answers.family || answers.budget > 0 || free;
  const rest = meant ? advise(free ? pool.filter((t) => !t.from && !t.meal) : pool, answers, tagged, count) : [];
  return [...named.map((item) => ({ item, reasons: [] as Reason[] })), ...rest.filter((a) => !named.includes(a.item))].slice(0, count);
}
