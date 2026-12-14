import { describe, expect, it } from 'vitest';
import { buildLevel, customOf, emptyCustoms, levelImage, toggleLayer, withoutLines } from '@/core/menu/custom';
import { parseMenu } from '@/core/menu/parse';

const drink = parseMenu({
  categories: [{ id: 'c', name: 'C' }],
  products: [{ id: 'd', categoryId: 'c', name: 'D', price: 100, image: 'full', build: { base: 'empty', layers: [{ name: 'Ice', image: 'ice' }, { name: 'Milk', image: 'milk' }, { name: 'Tea', image: 'full' }] } }, { id: 'x', categoryId: 'c', name: 'X', price: 1, image: 'x', build: { base: '', layers: [] } }],
}).products;
const [d, x] = drink;

describe('built drinks', () => {
  it('ignores a malformed build', () => {
    expect(x?.build).toBeUndefined();
  });

  it('shows the last layer still in the glass, and goes back when one is taken out', () => {
    if (!d) throw new Error('no drink');
    expect(levelImage(d, buildLevel(d, customOf(emptyCustoms, 'd')))).toBe('full');
    const noTea = toggleLayer(emptyCustoms, 'd', 'Tea');
    expect(levelImage(d, buildLevel(d, customOf(noTea, 'd')))).toBe('milk');
    const noAll = toggleLayer(toggleLayer(noTea, 'd', 'Milk'), 'd', 'Ice');
    expect(levelImage(d, buildLevel(d, customOf(noAll, 'd')))).toBe('empty');
    expect(withoutLines(d, customOf(noAll, 'd'))).toEqual(['Ice', 'Milk', 'Tea']);
  });

  it('putting a layer back clears the change', () => {
    const once = toggleLayer(emptyCustoms, 'd', 'Tea');
    expect(toggleLayer(once, 'd', 'Tea').size).toBe(0);
  });
});
