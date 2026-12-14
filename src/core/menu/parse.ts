import type { Category, Extra, MenuData, Product, ProductBuild } from './types';

/** Empty menu: safe fallback when nothing valid is available. */
export const emptyMenu: MenuData = {
  version: 0,
  currency: 'USD',
  categories: [],
  products: [],
};

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const rec = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** A drink built in layers: needs a base picture and at least one named layer with a picture. */
function parseBuild(raw: unknown): ProductBuild | undefined {
  const o = rec(raw);
  const layers = list(o.layers)
    .map((l) => ({ name: str(rec(l).name), image: str(rec(l).image) }))
    .filter((l) => l.name !== '' && l.image !== '');
  return str(o.base) !== '' && layers.length > 0 ? { base: str(o.base), layers } : undefined;
}

/**
 * Builds a MenuData from untrusted JSON (bundled file, remote file, localStorage).
 * Missing or wrongly typed fields get safe defaults and never throw; entries
 * without an id are dropped. Same idea as `fromJson` in the Flutter reference app.
 */
export function parseMenu(raw: unknown): MenuData {
  const root = rec(raw);
  const categories: Category[] = list(root.categories)
    .map((c, i) => {
      const o = rec(c);
      return { id: str(o.id), name: str(o.name), order: num(o.order, i) };
    })
    .filter((c) => c.id !== '')
    .sort((a, b) => a.order - b.order);

  const known = new Set(categories.map((c) => c.id));
  const products: Product[] = list(root.products)
    .map((p) => {
      const o = rec(p);
      return {
        id: str(o.id),
        categoryId: str(o.categoryId),
        name: str(o.name),
        description: str(o.description),
        price: Math.max(0, Math.round(num(o.price))),
        image: str(o.image),
        tags: list(o.tags).filter((t): t is string => typeof t === 'string'),
        available: o.available !== false,
        ingredients: list(o.ingredients).filter((t): t is string => typeof t === 'string'),
        build: parseBuild(o.build),
        extras: list(o.extras)
          .map((x): Extra => {
            const e = rec(x);
            return { name: str(e.name), price: Math.max(0, Math.round(num(e.price))) };
          })
          .filter((x) => x.name !== ''),
      };
    })
    .filter((p) => p.id !== '' && known.has(p.categoryId));

  return {
    version: num(root.version),
    currency: str(root.currency, 'USD'),
    categories,
    products,
  };
}
