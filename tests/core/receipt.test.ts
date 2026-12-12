import { describe, expect, it } from 'vitest';
import { changeQty, emptyOrder } from '@/core/menu/order';
import { buildReceipt, receiptNumber } from '@/core/menu/receipt';
import type { MenuData } from '@/core/menu/types';

const p = (id: string, price: number, available = true) => ({ id, categoryId: 'c', name: id, description: '', price, image: '', tags: [], available, ingredients: [], extras: [] });
const menu: MenuData = { version: 1, currency: 'BOB', categories: [{ id: 'c', name: 'C', order: 1 }], products: [p('a', 2000), p('b', 500), p('x', 900, false)] };

describe('receipt', () => {
  it('bills available products in menu order and the total matches the lines', () => {
    let o = changeQty(emptyOrder, 'b', 3);
    o = changeQty(o, 'a', 2);
    o = changeQty(o, 'x', 1);
    const r = buildReceipt(menu, o, 'cash', Date.UTC(2026, 0, 1));
    expect(r.lines.map((l) => l.id)).toEqual(['a', 'b']);
    expect(r.total).toBe(5500);
    expect(r.lines.reduce((s, l) => s + l.total, 0)).toBe(r.total);
    expect(r.method).toBe('cash');
  });

  it('makes a stable 6 character number', () => {
    expect(receiptNumber(1_000_000_000_000)).toHaveLength(6);
    expect(receiptNumber(1_000_000_000_000)).toBe(receiptNumber(1_000_000_000_500));
  });
});
