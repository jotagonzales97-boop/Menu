import { describe, expect, it } from 'vitest';
import { checkPlace, cleanNote, recordPlace, type OrderLimits } from '@/core/menu/guard';
import { changeQty, emptyOrder, MAX_ITEMS, orderCount } from '@/core/menu/order';

const limits: OrderLimits = { maxItems: 40, maxNoteChars: 20, cooldownSec: 45, perHour: 3 };
const T = 1_000_000_000_000;

describe('order guard', () => {
  it('lets the first order through', () => {
    expect(checkPlace([], T, limits)).toEqual({ ok: true });
  });

  it('makes a second order wait for the cooldown', () => {
    const r = checkPlace([T - 10_000], T, limits);
    expect(r).toEqual({ ok: false, reason: 'cooldown', waitSec: 35 });
    expect(checkPlace([T - 46_000], T, limits)).toEqual({ ok: true });
  });

  it('caps the orders in a rolling hour and says how long to wait', () => {
    const h = [T - 3_000_000, T - 2_000_000, T - 100_000];
    const r = checkPlace(h, T, limits);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('hourly');
      expect(r.waitSec).toBe(600);
    }
  });

  it('forgets orders older than an hour', () => {
    expect(recordPlace([T - 4_000_000, T - 10], T)).toEqual([T - 10, T]);
    expect(checkPlace([T - 3_700_000, T - 3_800_000, T - 3_900_000], T, limits)).toEqual({ ok: true });
  });

  it('ignores timestamps from the future (a wrong clock)', () => {
    expect(checkPlace([T + 5_000_000], T, limits)).toEqual({ ok: true });
  });

  it('cleans notes: control characters, extra spaces and length', () => {
    expect(cleanNote('  sin\u0000 azucar\n\n bien   caliente ', 100)).toBe('sin azucar bien caliente');
    expect(cleanNote('x'.repeat(50), 20)).toHaveLength(20);
  });

  it('stops adding units past MAX_ITEMS in total', () => {
    let o = emptyOrder;
    for (let i = 0; i < MAX_ITEMS + 10; i++) o = changeQty(o, `p${i % 5}`, 1);
    expect(orderCount(o)).toBe(MAX_ITEMS);
    // removing still works when full
    expect(orderCount(changeQty(o, 'p0', -1))).toBe(MAX_ITEMS - 1);
  });
});
