import type { Cents, MenuData, Product } from './types';

/** What the visitor has picked so far: product id -> quantity. Immutable, cheap to copy. */
export type Order = ReadonlyMap<string, number>;

export const emptyOrder: Order = new Map();
export const MAX_QTY = 20;
/** Most units in one order (a whole table is far below this). */
export const MAX_ITEMS = 40;

/** New order with the quantity of one product changed by `delta` (never below 0, above MAX_QTY, or past MAX_ITEMS in total). */
export function changeQty(order: Order, productId: string, delta: number): Order {
  if (delta > 0 && orderCount(order) >= MAX_ITEMS) return order;
  const next = new Map(order);
  const qty = Math.min(MAX_QTY, Math.max(0, (order.get(productId) ?? 0) + delta));
  if (qty === 0) next.delete(productId);
  else next.set(productId, qty);
  return next;
}

export const orderCount = (order: Order): number => [...order.values()].reduce((sum, q) => sum + q, 0);

/** Total in cents. Unknown or unavailable products are ignored, so a stale order never overcharges. */
export function orderTotal(menu: MenuData, order: Order): Cents {
  let total = 0;
  for (const p of menu.products) {
    const qty = order.get(p.id);
    if (qty && p.available) total += p.price * qty;
  }
  return total;
}

/**
 * Products worth offering next: available ones not in the order yet, those from categories the visitor
 * has NOT picked from first (a drink with a dessert), then the rest in menu order.
 */
export function recommend(menu: MenuData, order: Order, limit: number): Product[] {
  const picked = new Set(menu.products.filter((p) => order.has(p.id)).map((p) => p.categoryId));
  const rest = menu.products.filter((p) => p.available && !order.has(p.id));
  const fresh = rest.filter((p) => !picked.has(p.categoryId));
  return [...fresh, ...rest.filter((p) => picked.has(p.categoryId))].slice(0, limit);
}
