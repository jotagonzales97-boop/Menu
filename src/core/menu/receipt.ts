import { cartTotal, customOf, emptyCustoms, extraLines, lineTotal, type Customs, type ExtraLine } from './custom';
import { cleanNote } from './guard';
import type { Cents, MenuData } from './types';
import type { Order } from './order';

export type PayMethod = 'qr' | 'card' | 'cash';

export interface ReceiptLine {
  id: string;
  name: string;
  qty: number;
  unit: Cents;
  extras: ExtraLine[];
  /** The visitor's note for this product ("" when none). */
  note: string;
  /** Product times quantity plus its extras. */
  total: Cents;
}

export interface Receipt {
  number: string;
  /** ISO timestamp. */
  issuedAt: string;
  method: PayMethod;
  currency: string;
  lines: ReceiptLine[];
  /** The note for the whole order ("" when none). */
  note: string;
  total: Cents;
}

/** Short, readable order number from the clock (no server involved). Same time -> same number. */
export function receiptNumber(now: number): string {
  return Math.floor(now / 1000).toString(36).toUpperCase().slice(-6).padStart(6, '0');
}

/**
 * The invoice of an order: only available products are billed, in menu order, and the total
 * always equals the sum of the lines (so it matches what the visitor saw).
 */
export function buildReceipt(menu: MenuData, order: Order, method: PayMethod, now: number, customs: Customs = emptyCustoms, note = '', noteMax = 200): Receipt {
  const lines: ReceiptLine[] = [];
  for (const p of menu.products) {
    const qty = order.get(p.id);
    if (!qty || !p.available) continue;
    const custom = customOf(customs, p.id);
    lines.push({ id: p.id, name: p.name, qty, unit: p.price, extras: extraLines(p, custom), note: cleanNote(custom.note, noteMax), total: lineTotal(p, qty, custom) });
  }
  return {
    number: receiptNumber(now),
    issuedAt: new Date(now).toISOString(),
    method,
    currency: menu.currency,
    lines,
    note: cleanNote(note, noteMax),
    total: cartTotal(menu, order, customs),
  };
}
