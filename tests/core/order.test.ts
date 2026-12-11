import { describe, expect, it } from 'vitest';
import { changeQty, emptyOrder, MAX_QTY, orderCount, orderTotal } from '@/core/menu/order';
import type { MenuData } from '@/core/menu/types';

const menu: MenuData = {
  version: 1,
  currency: 'BOB',
  categories: [{ id: 'c', name: 'C', order: 1 }],
  products: [
    { id: 'a', categoryId: 'c', name: 'A', description: '', price: 1500, image: '', tags: [], available: true, ingredients: [], extras: [] },
    { id: 'b', categoryId: 'c', name: 'B', description: '', price: 800, image: '', tags: [], available: false, ingredients: [], extras: [] },
  ],
};

describe('order', () => {
  it('adds and removes quantities without mutating', () => {
    const one = changeQty(emptyOrder, 'a', 1);
    expect(emptyOrder.size).toBe(0);
    expect(one.get('a')).toBe(1);
    expect(changeQty(one, 'a', -1).has('a')).toBe(false);
  });

  it('never goes below zero or above the limit', () => {
    expect(changeQty(emptyOrder, 'a', -3).size).toBe(0);
    expect(changeQty(emptyOrder, 'a', 999).get('a')).toBe(MAX_QTY);
  });

  it('totals in integer cents and skips unavailable or unknown products', () => {
    let o = changeQty(emptyOrder, 'a', 2);
    o = changeQty(o, 'b', 1);
    o = changeQty(o, 'zzz', 1);
    expect(orderTotal(menu, o)).toBe(3000);
    expect(orderCount(o)).toBe(4);
  });
});
