import { orderTotal, type Order } from './order';
import type { Cents, MenuData, Product } from './types';

/** Most units of one extra on one line. */
export const MAX_EXTRA = 10;

/** What the visitor changed on one line of the cart: extras (name -> units) and a free note. */
export interface Custom {
  extras: Readonly<Record<string, number>>;
  note: string;
}

/** Per product id. Immutable, like `Order`; a product with nothing changed has no entry. */
export type Customs = ReadonlyMap<string, Custom>;

export const emptyCustoms: Customs = new Map();
const plain: Custom = { extras: {}, note: '' };

export const customOf = (customs: Customs, productId: string): Custom => customs.get(productId) ?? plain;

function store(customs: Customs, productId: string, custom: Custom): Customs {
  const next = new Map(customs);
  if (!custom.note && Object.keys(custom.extras).length === 0) next.delete(productId);
  else next.set(productId, custom);
  return next;
}

/** New customs with the units of one extra changed by `delta` (never below 0 or above MAX_EXTRA). */
export function changeExtra(customs: Customs, productId: string, extra: string, delta: number): Customs {
  const cur = customOf(customs, productId);
  const qty = Math.min(MAX_EXTRA, Math.max(0, (cur.extras[extra] ?? 0) + delta));
  const extras = { ...cur.extras };
  if (qty === 0) delete extras[extra];
  else extras[extra] = qty;
  return store(customs, productId, { ...cur, extras });
}

export function setNote(customs: Customs, productId: string, note: string): Customs {
  return store(customs, productId, { ...customOf(customs, productId), note });
}

/** Forgets the changes of a product (when it leaves the order). */
export function dropCustom(customs: Customs, productId: string): Customs {
  if (!customs.has(productId)) return customs;
  const next = new Map(customs);
  next.delete(productId);
  return next;
}

export interface ExtraLine {
  name: string;
  qty: number;
  unit: Cents;
  total: Cents;
}

/** The extras of a line that the product really offers, with units picked (menu order). */
export function extraLines(product: Product, custom: Custom): ExtraLine[] {
  const lines: ExtraLine[] = [];
  for (const e of product.extras) {
    const qty = custom.extras[e.name] ?? 0;
    if (qty > 0) lines.push({ name: e.name, qty, unit: e.price, total: e.price * qty });
  }
  return lines;
}

/** One cart line in cents: the product times its quantity, plus the extras picked for it. */
export function lineTotal(product: Product, qty: number, custom: Custom): Cents {
  return product.price * qty + extraLines(product, custom).reduce((sum, e) => sum + e.total, 0);
}

/** The whole cart in cents: available products only, extras included. */
export function cartTotal(menu: MenuData, order: Order, customs: Customs): Cents {
  let total = orderTotal(menu, order);
  for (const p of menu.products) {
    if (order.get(p.id) && p.available) total += extraLines(p, customOf(customs, p.id)).reduce((sum, e) => sum + e.total, 0);
  }
  return total;
}
