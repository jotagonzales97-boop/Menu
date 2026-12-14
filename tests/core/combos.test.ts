import { describe, expect, it } from 'vitest';
import { suggestCombos } from '@/core/menu/combos';
import { changeQty, emptyOrder } from '@/core/menu/order';
import type { MenuData, Product } from '@/core/menu/types';

const p = (id: string, categoryId: string, image = 'img', available = true): Product => ({ id, categoryId, name: id, description: '', price: 1000, image, tags: [], available, ingredients: [], extras: [] });
const menu: MenuData = {
  version: 1,
  currency: 'BOB',
  categories: [],
  products: [p('cafe', 'hot'), p('te', 'hot'), p('torta', 'cake'), p('torta2', 'cake'), p('torta-sin-foto', 'cake', ''), p('torta-agotada', 'cake', 'img', false), p('panini', 'food'), p('panini2', 'food')],
};
const pairs = { hot: ['cake', 'food'], cake: ['hot'], food: ['hot'] };

describe('suggestCombos', () => {
  it('offers partner categories of what was picked, alternating, with photo and in stock', () => {
    const o = changeQty(emptyOrder, 'cafe', 1);
    expect(suggestCombos(menu, o, pairs, 10).map((x) => x.id)).toEqual(['torta', 'panini', 'torta2', 'panini2']);
  });

  it('never suggests what is already in the order and respects the limit', () => {
    let o = changeQty(emptyOrder, 'cafe', 1);
    o = changeQty(o, 'torta', 1);
    expect(suggestCombos(menu, o, pairs, 10).map((x) => x.id)).toEqual(['panini', 'panini2']);
    expect(suggestCombos(menu, changeQty(emptyOrder, 'cafe', 1), pairs, 2)).toHaveLength(2);
  });

  it('offers something with an empty order', () => {
    expect(suggestCombos(menu, emptyOrder, pairs, 3).length).toBeGreaterThan(0);
  });
});
