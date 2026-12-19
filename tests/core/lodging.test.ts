import { describe, expect, it } from 'vitest';
import { lodging } from '@/config/lodging';
import { addDays, formatUsd, nightlyCents, nightsBetween } from '@/core/lodging/quote';

const room = (id: string) => lodging.rooms.find((r) => r.id === id)!;

describe('lodging quote', () => {
  it('counts nights and refuses broken or backwards dates', () => {
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect([nightsBetween('2026-12-20', '2026-12-20'), nightsBetween('', '2026-12-20'), nightsBetween('2026-12-22', '2026-12-20')]).toEqual([0, 0, 0]);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('charges a private room by guests and a dorm by bed', () => {
    expect(nightlyCents(room('private'), 1, false, 15)).toBe(1800);
    expect(nightlyCents(room('private'), 9, false, 15)).toBe(2300);
    expect(nightlyCents(room('dorm'), 3, false, 15)).toBe(3600);
  });

  it('discounts students only where it applies', () => {
    expect(nightlyCents(room('family'), 4, true, 15)).toBe(2720);
    expect(nightlyCents(room('private'), 1, true, 15)).toBe(1800);
  });

  it('writes money without useless decimals', () => {
    expect([formatUsd(1800, 'USD'), formatUsd(1550, 'USD')]).toEqual(['18 USD', '15.50 USD']);
  });
});
