import { describe, expect, it } from 'vitest';
import { bevelLight, cutColumn, edgeDistance } from '@/core/relief/bevel';

// a 9x9 picture with a 7x7 square in the middle
const size = 9;
const square = Array.from({ length: size * size }, (_, i) => {
  const x = i % size;
  const y = Math.floor(i / size);
  return x > 0 && x < 8 && y > 0 && y < 8 ? 255 : 0;
});
const at = (a: Float32Array, x: number, y: number) => a[y * size + x]!;

describe('bevel', () => {
  it('measures how deep inside the shape a pixel is', () => {
    const d = edgeDistance(square, size, size);
    expect(at(d, 0, 0)).toBe(0);
    expect(at(d, 1, 4)).toBe(1);
    expect(at(d, 4, 4)).toBe(4);
  });

  it('cuts a shape by how much of it is wanted, not by its width', () => {
    expect(cutColumn(square, size, size, 0, size, 0.5)).toBe(4);
    expect(cutColumn(square, size, size, 0, size, 1)).toBe(7);
  });

  it('lights the rim facing the lamp and shades the opposite one', () => {
    const light = bevelLight(square, size, size, 3, 1, 0);
    expect(at(light, 7, 4)).toBeGreaterThan(0);
    expect(at(light, 1, 4)).toBeLessThan(0);
    expect(at(light, 4, 4)).toBeCloseTo(0);
    expect(at(light, 0, 0)).toBe(0);
  });
});
