import type { Cents, MenuData } from './types';
import { orderTotal, type Order } from './order';

export type PayMethod = 'qr' | 'card' | 'cash';

export interface ReceiptLine {
  id: string;
  name: string;
  qty: number;
  unit: Cents;
  total: Cents;
}

export interface Receipt {
  number: string;
  /** ISO timestamp. */
  issuedAt: string;
  method: PayMethod;
  currency: string;
  lines: ReceiptLine[];
  total: Cents;
}

/** Short, readable order number from the clock (no server involved). Same time -> same number. */
export function receiptNumber(now: number): string {
  return Math.floor(now / 1000).toString(36).toUpperCase().slice(-6).padStart(6, '0');
}

/**
 * The receipt of an order: only available products are billed, in menu order, and the total
 * always equals the sum of the lines (so it matches what the visitor saw).
 */
export function buildReceipt(menu: MenuData, order: Order, method: PayMethod, now: number): Receipt {
  const lines: ReceiptLine[] = [];
  for (const p of menu.products) {
    const qty = order.get(p.id);
    if (qty && p.available) lines.push({ id: p.id, name: p.name, qty, unit: p.price, total: p.price * qty });
  }
  return {
    number: receiptNumber(now),
    issuedAt: new Date(now).toISOString(),
    method,
    currency: menu.currency,
    lines,
    total: orderTotal(menu, order),
  };
}
