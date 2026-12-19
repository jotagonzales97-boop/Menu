import { describe, expect, it } from 'vitest';
import { shuffled } from '@/core/home/deck';

/** Repeatable pseudo-random numbers. */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('shuffled', () => {
  it('deals every card once, never starting with the one on show', () => {
    const random = seeded(7);
    let shown = -1;
    for (let round = 0; round < 50; round++) {
      const deck = shuffled(9, shown, random);
      expect([...deck].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      expect(deck[0]).not.toBe(shown);
      shown = deck[8]!;
    }
  });

  it('changes the order between rounds', () => {
    const random = seeded(3);
    expect(shuffled(9, -1, random)).not.toEqual(shuffled(9, -1, random));
  });

  it('copes with a single card', () => {
    expect(shuffled(1, 0, Math.random)).toEqual([0]);
  });
});
