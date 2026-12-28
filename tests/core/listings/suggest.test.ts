import { describe, expect, it } from 'vitest';
import { other, suggest, type Idea } from '@/core/listings/suggest';

const idea = (name: string, extra: Partial<Idea> = {}): Idea => ({ name, moments: [], day: '', trip: false, closed: [], from: 0, meal: false, indoor: false, tastes: [], ...extra });
const pool = [
  idea('plaza'),
  idea('museo', { indoor: true, closed: [1] }),
  idea('mirador', { moments: ['afternoon'] }),
  idea('torre', { moments: ['night'] }),
  idea('salteñas', { meal: true, indoor: true, moments: ['morning'], tastes: ['saltena'] }),
  idea('almuerzo', { meal: true, indoor: true, moments: ['noon'] }),
  idea('cena', { meal: true, indoor: true, moments: ['night'] }),
  idea('cráter', { trip: true }),
  idea('fiesta', { day: '2026-12-29' }),
];
const dry = (...days: string[]) => days.map((day) => ({ day, rainy: false }));
const names = (d: { stops: { item: Idea }[] }) => d.stops.map((s) => s.item.name);

describe('suggest', () => {
  it('starts the first day with a salteña and follows the hours', () => {
    const [first] = suggest(pool, dry('2026-12-30'));
    expect(first!.stops.map((s) => `${s.slot} ${s.item.name}`)).toEqual(['morning salteñas', 'morning plaza', 'noon almuerzo', 'afternoon museo', 'night cena']);
  });

  it('never repeats and never sends to a closed door', () => {
    // 2026-12-28 is a Monday: the museum is closed
    const [monday, next] = suggest(pool, dry('2026-12-28', '2026-12-30'));
    expect(names(monday!)).not.toContain('museo');
    expect(names(next!)).toContain('museo');
    expect(names(next!).filter((n) => names(monday!).includes(n))).toEqual([]);
  });

  it('goes under a roof when it rains', () => {
    const [day] = suggest(pool, [{ day: '2026-12-30', rainy: true }]);
    expect(names(day!)[1]).toBe('museo');
  });

  it('puts what has a date on its day', () => {
    const [, second] = suggest(pool, dry('2026-12-28', '2026-12-29'));
    expect(second!.stops[0]).toMatchObject({ slot: 'dated', item: { name: 'fiesta' } });
  });

  it('takes the trip from the third day on, and waits for a dry one', () => {
    const plan = suggest(pool, [{ day: '2026-12-30', rainy: false }, { day: '2026-12-31', rainy: false }, { day: '2027-01-01', rainy: true }, { day: '2027-01-02', rainy: false }]);
    expect(plan.map((d) => names(d).includes('cráter'))).toEqual([false, false, false, true]);
  });

  it('goes out of town when the city has nothing new left', () => {
    const [, second] = suggest([idea('plaza'), idea('cráter', { trip: true })], dry('2026-12-30', '2026-12-31'));
    expect(names(second!)).toEqual(['cráter']);
  });

  it('gives the whole day to a date out of town, but never the first one', () => {
    const market = idea('mercado', { day: '2026-12-31', trip: true });
    const [first, second] = suggest([market, ...pool], dry('2026-12-30', '2026-12-31'));
    expect(names(second!)).toEqual(['mercado', 'cena'].filter((n) => !names(first!).includes(n)));
    expect(names(suggest([market, ...pool], dry('2026-12-31'))[0]!)).not.toContain('mercado');
  });

  it('offers another of the same kind, never one already there', () => {
    const lunch = pool.find((i) => i.name === 'almuerzo')!;
    const more = [...pool, idea('mercado', { meal: true, moments: ['noon'] })];
    const day = { day: '2026-12-30', rainy: false };
    expect(other(more, lunch, 'noon', day, new Set())?.name).toBe('mercado');
    // nothing left for noon: a meal of another hour rather than a sight
    expect(other(more, lunch, 'noon', day, new Set(['mercado']))?.name).toBe('salteñas');
    expect(other(more, lunch, 'noon', day, new Set(['mercado', 'salteñas', 'cena']))).toBeUndefined();
  });
});
