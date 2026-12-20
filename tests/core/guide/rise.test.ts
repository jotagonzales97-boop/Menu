import { describe, expect, it } from 'vitest';
import { rise } from '@/core/guide/rise';

const way = { from: 1, span: 0.5 };

describe('rise', () => {
  it('waits below the screen and stays once arrived', () => {
    expect(rise(1200, 1000, way)).toBe(0);
    expect(rise(500, 1000, way)).toBe(1);
    expect(rise(-300, 1000, way)).toBe(1);
  });

  it('slows down as it arrives', () => {
    expect(rise(750, 1000, way)).toBeCloseTo(0.75);
  });

  it('sets off later with a delay and still arrives at the same point', () => {
    expect(rise(900, 1000, way, 0.3)).toBe(0);
    expect(rise(750, 1000, way, 0.3)).toBeLessThan(rise(750, 1000, way));
    expect(rise(500, 1000, way, 0.3)).toBe(1);
  });
});
