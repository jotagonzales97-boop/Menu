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
