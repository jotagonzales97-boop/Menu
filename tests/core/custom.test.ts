import { describe, expect, it } from 'vitest';
import { cartTotal, changeExtra, customOf, dropCustom, emptyCustoms, extraLines, lineTotal, MAX_EXTRA, setNote } from '@/core/menu/custom';
import { changeQty, emptyOrder } from '@/core/menu/order';
import { buildReceipt } from '@/core/menu/receipt';
import type { MenuData, Product } from '@/core/menu/types';

const latte: Product = {
  id: 'latte',
  categoryId: 'c',
  name: 'Latte',
  description: '',
  price: 1800,
  image: '',
  tags: [],
  available: true,
  ingredients: [],
  extras: [
    { name: 'Espresso extra', price: 500 },
    { name: 'Leche de soja', price: 0 },
  ],
};
const cake: Product = { ...latte, id: 'cake', name: 'Cake', price: 1000, extras: [] };
const menu: MenuData = { version: 1, currency: 'BOB', categories: [{ id: 'c', name: 'C', order: 1 }], products: [latte, cake] };

describe('customs', () => {
  it('counts extras per line and never goes below 0 or above the maximum', () => {
    let c = changeExtra(emptyCustoms, 'latte', 'Espresso extra', 2);
    expect(customOf(c, 'latte').extras['Espresso extra']).toBe(2);
    c = changeExtra(c, 'latte', 'Espresso extra', -5);
    expect(c.has('latte')).toBe(false);
    c = changeExtra(emptyCustoms, 'latte', 'Espresso extra', 99);
    expect(customOf(c, 'latte').extras['Espresso extra']).toBe(MAX_EXTRA);
  });

  it('keeps notes and forgets empty entries', () => {
    let c = setNote(emptyCustoms, 'latte', 'extra hot');
    expect(customOf(c, 'latte').note).toBe('extra hot');
    c = setNote(c, 'latte', '');
    expect(c.size).toBe(0);
    expect(dropCustom(setNote(emptyCustoms, 'latte', 'x'), 'latte').size).toBe(0);
  });

  it('prices a line with its extras and ignores extras the product does not offer', () => {
    let c = changeExtra(emptyCustoms, 'latte', 'Espresso extra', 2);
    c = changeExtra(c, 'latte', 'Invented', 3);
    const lines = extraLines(latte, customOf(c, 'latte'));
    expect(lines.map((l) => l.name)).toEqual(['Espresso extra']);
    expect(lineTotal(latte, 2, customOf(c, 'latte'))).toBe(2 * 1800 + 1000);
  });

  it('totals only what is in the order and available', () => {
    const o = changeQty(emptyOrder, 'latte', 1);
    // extras of a product that is not in the order are not billed
    const c = changeExtra(changeExtra(emptyCustoms, 'latte', 'Espresso extra', 1), 'cake', 'Anything', 1);
    expect(cartTotal(menu, o, c)).toBe(1800 + 500);
  });

  it('puts extras and notes on the invoice and the total matches the lines', () => {
    let o = changeQty(emptyOrder, 'latte', 2);
    o = changeQty(o, 'cake', 1);
    let c = changeExtra(emptyCustoms, 'latte', 'Espresso extra', 1);
    c = setNote(c, 'latte', ' no sugar ');
    const r = buildReceipt(menu, o, 'qr', Date.UTC(2026, 0, 1), c, ' table 4 ');
    expect(r.lines[0]?.extras).toEqual([{ name: 'Espresso extra', qty: 1, unit: 500, total: 500 }]);
    expect(r.lines[0]?.note).toBe('no sugar');
    expect(r.note).toBe('table 4');
    expect(r.lines.reduce((s, l) => s + l.total, 0)).toBe(r.total);
    expect(r.total).toBe(2 * 1800 + 500 + 1000);
  });
});
