import { describe, expect, it } from 'vitest';
import { localizeMenu, parseMenuText, type MenuText } from '@/core/menu/localize';
import type { MenuData } from '@/core/menu/types';

const menu: MenuData = {
  version: 1,
  currency: 'BOB',
  categories: [{ id: 'c', name: 'Calientes', order: 1 }],
  products: [
    { id: 'a', categoryId: 'c', name: 'Cafe', description: 'Fuerte', price: 100, image: '', tags: [], available: true, ingredients: ['Leche'], extras: [{ name: 'Leche de soja', price: 0 }] },
    { id: 'b', categoryId: 'c', name: 'Sin traducir', description: 'Texto', price: 200, image: '', tags: [], available: true, ingredients: [], extras: [], build: { base: 'x', layers: [{ name: 'Hielo', image: 'y' }] } },
  ],
};
const text: MenuText = {
  categories: { c: 'Hot drinks' },
  products: { a: { name: 'Coffee', description: 'Strong' } },
  extras: { 'Leche de soja': 'Soy milk' },
  parts: { Leche: 'Milk', Hielo: 'Ice' },
};

describe('localizeMenu', () => {
  it('translates names, descriptions, extras and parts and keeps ids and prices', () => {
    const m = localizeMenu(menu, text);
    expect(m.categories[0]?.name).toBe('Hot drinks');
    const a = m.products[0];
    expect([a?.id, a?.name, a?.description, a?.price]).toEqual(['a', 'Coffee', 'Strong', 100]);
    expect(a?.extras[0]).toEqual({ name: 'Soy milk', price: 0 });
    expect(a?.ingredients).toEqual(['Milk']);
    expect(m.products[1]?.build?.layers[0]?.name).toBe('Ice');
  });

  it('keeps what has no translation', () => {
    const b = localizeMenu(menu, text).products[1];
    expect([b?.name, b?.description]).toEqual(['Sin traducir', 'Texto']);
  });

  it('returns the menu itself without a translation', () => {
    expect(localizeMenu(menu, null)).toBe(menu);
  });

  it('parses untrusted text without throwing', () => {
    expect(parseMenuText(null)).toEqual({ categories: {}, products: {}, extras: {}, parts: {} });
    const t = parseMenuText({ categories: { c: 'Hot', d: 5 }, products: { a: { name: 'Coffee', description: 7 } }, extras: 'x', parts: { Leche: 'Milk' } });
    expect(t.categories).toEqual({ c: 'Hot' });
    expect(t.products.a).toEqual({ name: 'Coffee' });
    expect(t.parts).toEqual({ Leche: 'Milk' });
  });
});
