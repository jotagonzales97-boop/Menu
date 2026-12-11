import { describe, expect, it, vi } from 'vitest';
import { parseMenu } from '../../src/core/menu/parse';
import { buildPages, categoryStarts } from '../../src/core/menu/selectors';
import { formatMoney } from '../../src/core/money';
import { createStaticMenuSource } from '../../src/data/menu/static-source';

const raw = {
  version: 2,
  currency: 'BOB',
  categories: [
    { id: 'b', name: 'B', order: 2 },
    { id: 'a', name: 'A', order: 1 },
  ],
  products: [
    { id: 'p1', categoryId: 'b', name: 'P1', price: 1000 },
    { id: 'p2', categoryId: 'a', name: 'P2', price: 1500.4, available: false },
    { id: 'p3', categoryId: 'a', name: 'P3', price: 2000 },
    { id: 'orphan', categoryId: 'zzz', name: 'X', price: 1 },
    { name: 'no id', categoryId: 'a' },
  ],
};

describe('parseMenu', () => {
  it('sorts categories, drops invalid products and fills safe defaults', () => {
    const menu = parseMenu(raw);
    expect(menu.categories.map((c) => c.id)).toEqual(['a', 'b']);
    expect(menu.products.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(menu.products[1]).toMatchObject({ price: 1500, available: false, image: '', tags: [] });
  });

  it('never throws on garbage', () => {
    for (const bad of [null, undefined, 5, 'x', [], { categories: 'no' }]) {
      expect(() => parseMenu(bad)).not.toThrow();
    }
    expect(parseMenu(null).products).toEqual([]);
  });
});

describe('notebook pages', () => {
  it('orders pages by category and marks where each category starts', () => {
    const pages = buildPages(parseMenu(raw));
    expect(pages.map((p) => p.product.id)).toEqual(['p2', 'p3', 'p1']);
    expect(categoryStarts(pages)).toEqual(new Map([['a', 0], ['b', 2]]));
  });
});

describe('formatMoney', () => {
  it('formats cents with the currency', () => {
    expect(formatMoney(1500, 'USD', 'en')).toBe('$15.00');
  });
});

describe('static menu source', () => {
  const store = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  const json = (data: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => data }) as Response);

  it('answers instantly from the bundle and makes no request without a remote URL', async () => {
    const fetchFn = json(raw);
    const src = createStaticMenuSource({ bundled: raw, remoteUrl: '', storage: store(), storageKey: 'k', fetchFn });
    expect(src.current().version).toBe(2);
    expect(await src.refresh()).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('adopts and stores a newer remote menu, ignores an older one', async () => {
    const storage = store();
    const newer = { ...raw, version: 3 };
    const a = createStaticMenuSource({ bundled: raw, remoteUrl: 'u', storage, storageKey: 'k', fetchFn: json(newer) });
    expect((await a.refresh())?.version).toBe(3);
    expect(a.current().version).toBe(3);

    // A fresh start uses the stored copy without any network.
    const b = createStaticMenuSource({ bundled: raw, remoteUrl: '', storage, storageKey: 'k' });
    expect(b.current().version).toBe(3);

    const c = createStaticMenuSource({ bundled: raw, remoteUrl: 'u', storage: store(), storageKey: 'k', fetchFn: json({ ...raw, version: 1 }) });
    expect(await c.refresh()).toBeNull();
  });

  it('keeps working offline', async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error('offline');
    });
    const src = createStaticMenuSource({ bundled: raw, remoteUrl: 'u', storage: store(), storageKey: 'k', fetchFn });
    expect(await src.refresh()).toBeNull();
    expect(src.current().version).toBe(2);
  });
});
