import { describe, expect, it } from 'vitest';
import { addLine, cancel, count, parseCart, reserveAll, free, parseOffice, reserve, sell, type OfficeState, type Reservation } from '@/core/office/office';

const seed: OfficeState = { products: [{ id: 'shirt', price: 5000, sizes: ['M'], stock: {}, counted: false, shown: true }], reservations: [], sales: [], cashiers: [], offers: [{ plan: 'featured', days: 30, cents: 0, on: true }] };
const one: Reservation = { id: 'r', product: 'shirt', size: 'M', qty: 1, name: 'Ana', phone: '70000000', at: '2027-01-01', status: 'waiting' };

describe('the counter', () => {
  it('does not say how many there are before anybody counts', () => {
    expect(free(seed, 'shirt', 'M')).toBeNull();
    expect(reserve(seed, one)).not.toBeNull();
  });

  it('holds what is put aside and never goes below what there is', () => {
    const held = reserve(count(seed, 'shirt', 'M', 1), one)!;
    expect(free(held, 'shirt', 'M')).toBe(0);
    expect(reserve(held, { ...one, id: 'r2' })).toBeNull();
    expect(free(cancel(held, 'r'), 'shirt', 'M')).toBe(1);
    const sold = sell(held, { id: 's', product: 'shirt', size: 'M', qty: 1, at: '2027-01-01', by: 'Caja' }, 'r')!;
    expect(sold.sales[0]!.cents).toBe(5000);
    expect(sold.reservations[0]!.status).toBe('sold');
    expect(sell(sold, { id: 's2', product: 'shirt', size: 'M', qty: 1, at: '2027-01-01', by: 'Caja' })).toBeNull();
  });

  it('holds a whole cart or nothing of it', () => {
    const two = count(seed, 'shirt', 'M', 2);
    const cart = addLine(addLine([], 'shirt', 'M'), 'shirt', 'M');
    expect(cart).toEqual([{ product: 'shirt', size: 'M', qty: 2 }]);
    let n = 0;
    const who = { name: 'Ana', phone: '70000000', at: '2027-01-01' };
    expect(reserveAll(two, cart, who, () => `r${n++}`)).toHaveProperty('state');
    expect(reserveAll(two, addLine(cart, 'shirt', 'M'), who, () => `r${n++}`)).toHaveProperty('short');
    expect(addLine(cart, 'shirt', 'M', -2)).toEqual([]);
    expect(parseCart([{ product: 'shirt', size: 'M', qty: -1 }, null])).toEqual([]);
  });

  it('reads what was stored over what there is from the start', () => {
    expect(parseOffice('broken', seed)).toEqual(seed);
    expect(parseOffice({ products: [{ id: 'shirt', price: -3, counted: true, stock: { M: 4 } }] }, seed).products[0]).toMatchObject({ price: 0, sizes: ['M'], stock: { M: 4 } });
  });
});
