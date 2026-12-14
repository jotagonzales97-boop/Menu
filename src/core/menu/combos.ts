import type { Order } from './order';
import type { MenuData, Product } from './types';

/**
 * Products that go well with what is in the order, to offer as a combo: for every category the visitor
 * picked from, the products of its partner categories (`pairs`, e.g. a coffee -> savoury and cakes),
 * one from each partner in turn so the offer is varied. Only available products with a photo, none
 * already in the order. With an empty order it offers the first partner of every category.
 */
export function suggestCombos(menu: MenuData, order: Order, pairs: Readonly<Record<string, readonly string[]>>, limit: number): Product[] {
  const pool = menu.products.filter((p) => p.available && p.image !== '' && !order.has(p.id));
  const picked = menu.products.filter((p) => order.has(p.id)).map((p) => p.categoryId);
  const sources = picked.length > 0 ? [...new Set(picked)] : Object.keys(pairs);
  const partners = [...new Set(sources.flatMap((c) => pairs[c] ?? []))].filter((c) => !sources.includes(c) || picked.length === 0);
  // one list per partner category, taken in turns
  const lists = partners.map((c) => pool.filter((p) => p.categoryId === c));
  const out: Product[] = [];
  for (let i = 0; out.length < limit && lists.some((l) => i < l.length); i++) {
    for (const l of lists) {
      const p = l[i];
      if (p && out.length < limit && !out.includes(p)) out.push(p);
    }
  }
  return out;
}
