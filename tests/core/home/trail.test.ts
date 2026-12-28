import { expect, it } from 'vitest';
import { home } from '@/config/home';
import { trail } from '@/core/home/trail';

it('the prints stay in their column, go down and swing to both sides', () => {
  const prints = trail(home.trail);
  expect(prints).toHaveLength(home.trail.bounds);
  prints.forEach((p, i) => {
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(1);
    expect(p.y).toBeGreaterThan(i ? prints[i - 1]!.y : 0);
    expect(Math.abs(p.turn)).toBeLessThan(45);
  });
  expect(Math.min(...prints.map((p) => p.x))).toBeLessThan(0.4);
  expect(Math.max(...prints.map((p) => p.x))).toBeGreaterThan(0.6);
});
