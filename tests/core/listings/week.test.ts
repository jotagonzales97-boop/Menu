import { describe, expect, it } from 'vitest';
import { cost, shut, span, stay, weekday } from '@/core/listings/week';

describe('the days of a stay', () => {
  it('counts them one after another, across the year', () => expect(stay('2026-12-31', 2)).toEqual(['2026-12-31', '2027-01-01']));

  it('takes both ends, up to the most there can be', () => {
    expect(span('2026-12-30', '2027-01-02', 3, 14)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(span('2026-12-30', '2026-12-30', 3, 14)).toHaveLength(1);
    expect(span('2026-12-01', '2027-03-01', 3, 14)).toHaveLength(14);
  });

  it('falls back to the usual length without a date that holds', () => {
    expect(span('2026-12-30', '', 3, 14)).toHaveLength(3);
    expect(span('2026-12-30', '2026-12-01', 3, 14)).toHaveLength(3);
  });

  it('knows what is closed', () => {
    // 2026-12-28 is a Monday
    expect(weekday('2026-12-28')).toBe(1);
    expect(shut({ closed: [1] }, '2026-12-28')).toBe(true);
    expect(shut({ closed: [1] }, '')).toBe(false);
  });

  it('adds up what is known', () => expect(cost([{ from: 10 }, { from: 0 }, { from: 15 }])).toBe(25));
});
