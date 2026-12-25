import { describe, expect, it } from 'vitest';
import { feasts } from '@/config/explore';
import { exploreText } from '@/config/strings/explore';
import { cityNow, daysTo, easter, next } from '@/core/events/calendar';

describe('calendar', () => {
  it('knows Easter', () => {
    expect([2024, 2025, 2026, 2027, 2038].map(easter)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']);
  });
  it('finds the next date, today included', () => {
    expect(next({ month: 12, day: 25 }, '2026-12-24')).toBe('2026-12-25');
    expect(next({ month: 12, day: 25 }, '2026-12-25')).toBe('2026-12-25');
    expect(next({ month: 12, day: 25 }, '2026-12-26')).toBe('2027-12-25');
    expect(next({ easter: -48 }, '2026-12-24')).toBe('2027-02-08');
    expect(next({ month: 3, weekday: 0, nth: 3 }, '2026-12-24')).toBe('2027-03-21');
    expect(next({ weekday: 0 }, '2026-12-24')).toBe('2026-12-27');
    expect(next({ weekday: 0 }, '2026-12-27')).toBe('2026-12-27');
  });
  it('has every feast ahead and with its text', () => {
    for (const f of feasts) {
      expect(daysTo(next(f.when, '2026-12-24'), '2026-12-24')).toBeGreaterThanOrEqual(0);
      expect(exploreText.agenda.feasts[f.id].name).toBeTruthy();
    }
  });
  it('tells the hour of the city, not of the visitor', () => {
    expect(cityNow(Date.UTC(2026, 11, 25, 2, 5), -4)).toEqual({ today: '2026-12-24', time: '22:05', moment: 'night', asleep: false });
    expect(cityNow(Date.UTC(2026, 11, 25, 5, 15), -4)).toEqual({ today: '2026-12-25', time: '01:15', moment: 'morning', asleep: true });
    expect(cityNow(Date.UTC(2026, 11, 24, 13, 0), -4).moment).toBe('morning');
    expect(cityNow(Date.UTC(2026, 11, 24, 20, 0), -4).moment).toBe('afternoon');
  });
});
