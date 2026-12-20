import { describe, expect, it } from 'vitest';
import { scrolled, step } from '@/core/guide/scene';

describe('scene', () => {
  it('counts the scroll while the section is pinned', () => {
    expect(scrolled(300, 4000, 1000)).toBe(0);
    expect(scrolled(-1500, 4000, 1000)).toBe(0.5);
    expect(scrolled(-9000, 4000, 1000)).toBe(1);
    expect(scrolled(0, 800, 1000)).toBe(1);
  });

  it('runs each move in its own stretch, slowing as it arrives', () => {
    expect(step(0.2, 0.3, 0.2)).toBe(0);
    expect(step(0.4, 0.3, 0.2)).toBeCloseTo(0.75);
    expect(step(0.9, 0.3, 0.2)).toBe(1);
  });
});
