import { describe, expect, it } from 'vitest';
import { clamp, easeInOut, fitDistance, orbitPosition, toRad, window01 } from '@/core/orbit';

describe('orbit maths', () => {
  it('clamps', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
  });

  it('eases from 0 to 1 and stays inside', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(2)).toBe(1);
    expect(easeInOut(-1)).toBe(0);
  });

  it('staggers a window of the progress', () => {
    expect(window01(0.2, 0.3, 0.8)).toBe(0);
    expect(window01(0.9, 0.3, 0.8)).toBe(1);
    expect(window01(0.55, 0.3, 0.8)).toBeCloseTo(0.5);
  });

  it('puts the camera above and beside the target', () => {
    const [x, y, z] = orbitPosition([1, 2, 3], 0, toRad(90), 5);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(7);
    expect(z).toBeCloseTo(3);
    const side = orbitPosition([0, 0, 0], 0, 0, 2);
    expect(side[0]).toBeCloseTo(2);
    expect(side[1]).toBeCloseTo(0);
  });

  it('keeps the distance to the target', () => {
    const p = orbitPosition([0, 0, 0], toRad(30), toRad(40), 3);
    expect(Math.hypot(...p)).toBeCloseTo(3);
  });

  it('fits the narrow side: a portrait phone needs more distance for a wide frame', () => {
    const landscape = fitDistance(0.3, 0.2, 30, 16 / 9);
    const portrait = fitDistance(0.3, 0.2, 30, 9 / 16);
    expect(portrait).toBeGreaterThan(landscape);
  });

  it('never divides by a zero aspect', () => {
    expect(Number.isFinite(fitDistance(0.3, 0.2, 30, 0))).toBe(true);
  });
});
