import { describe, expect, it } from 'vitest';
import { advise, understand, type Advisable, type Answers, type Like } from '@/core/listings/advise';

const thing = (id: string, part: Partial<Advisable> = {}): Advisable => ({ id, rank: 0, from: 0, meal: false, family: false, day: '', ...part });
const tagged: Record<Like, string[]> = { culture: ['museum'], food: [], nature: ['falls'], views: [], night: [], party: [] };
const pool = [thing('plaza', { rank: 1 }), thing('museum', { rank: 9, from: 40 }), thing('falls', { rank: 12 }), thing('lunch', { meal: true, rank: 1, from: 20 }), thing('dinner', { meal: true, rank: 2 }), thing('cafe', { meal: true, rank: 3 }), thing('feast', { day: '2027-01-01' })];
const answers = (part: Partial<Answers> = {}): Answers => ({ first: false, budget: 0, likes: [], family: false, ...part });
const ids = (a: Answers, n = 6) => advise(pool, a, tagged, n).map((r) => r.item.id);

describe('advise', () => {
  it('puts what was asked first, and says why', () => {
    const [top] = advise(pool, answers({ likes: ['nature'] }), tagged, 3);
    expect(top).toMatchObject({ item: { id: 'falls' }, reasons: ['nature'] });
  });

  it('never goes over the budget', () => expect(ids(answers({ budget: 20, likes: ['culture'] }))).not.toContain('museum'));

  it('brings dates only to who asks for feasts', () => {
    expect(ids(answers())).not.toContain('feast');
    expect(ids(answers({ likes: ['party'] }))[0]).toBe('feast');
  });

  it('keeps meals from crowding out the city, unless food is all they want', () => {
    expect(ids(answers({ first: true })).filter((i) => ['lunch', 'dinner', 'cafe'].includes(i))).toHaveLength(2);
    expect(ids(answers({ likes: ['food'] }), 3)).toEqual(['lunch', 'dinner', 'cafe']);
  });

  it('lifts what nobody should miss on a first visit', () => expect(ids(answers({ first: true }))[0]).toBe('plaza'));
});

describe('a sentence written to the guide', () => {
  const words = { culture: ['museo'], food: ['comer'], nature: [], views: ['mirador'], night: [], party: [], family: ['nino'], free: ['gratis'], cheap: ['barato'], cheapUpTo: 25 };

  it('is read by its words, without caring for accents', () => {
    const u = understand('Algo BARATO para comer con niños', words);
    expect(u.answers).toMatchObject({ likes: ['food'], family: true, budget: 25 });
    expect(understand('un mirador gratis, hasta Bs 40', words)).toMatchObject({ free: true, answers: { likes: ['views'], budget: 40 } });
  });
});
