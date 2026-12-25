import { describe, expect, it } from 'vitest';
import { autoWeek, cost, dayOf, parseDays, parseNotes, shut, stay, weekday, type Visit } from '@/core/listings/week';

const visit = (name: string, part: Partial<Visit> = {}): Visit => ({ name, moments: [], day: '', trip: false, closed: [], from: 0, meal: false, ...part });
// a Friday
const days = stay('2026-12-25', 7);

describe('the days of a stay', () => {
  it('goes over the end of a month and of a year', () => expect(days).toEqual(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']));
  it('knows the day of the week and what is closed on it', () => {
    expect(weekday('2026-12-28')).toBe(1);
    expect(shut({ closed: [1] }, '2026-12-28')).toBe(true);
    expect(shut({ closed: [1] }, '2026-12-29')).toBe(false);
    expect(shut({ closed: [1] }, '')).toBe(false);
  });
  it('gives the day chosen only when it is in the stay, and its own date to what has one', () => {
    expect(dayOf(visit('a'), { a: '2026-12-26' }, days)).toBe('2026-12-26');
    expect(dayOf(visit('a'), { a: '2027-02-01' }, days)).toBe('');
    expect(dayOf(visit('a', { day: '2026-12-27' }), { a: '2026-12-26' }, days)).toBe('2026-12-27');
  });
  it('adds up the known prices', () => expect(cost([{ from: 12 }, { from: 0 }, { from: 20 }])).toBe(32));
});

describe('the week made by itself', () => {
  it('fills the first days instead of spreading a few stops over the week', () => {
    const plan = autoWeek(['a', 'b', 'c', 'd'].map((n) => visit(n)), days);
    expect(new Set(Object.values(plan.days))).toEqual(new Set(['2026-12-25']));
  });
  it('gives every trip a day of its own, after the city', () => {
    const plan = autoWeek([visit('crater', { trip: true }), visit('plaza'), visit('waterfall', { trip: true })], days);
    expect(plan.days).toEqual({ plaza: '2026-12-25', crater: '2026-12-26', waterfall: '2026-12-27' });
  });
  it('leaves alone the day of a feast out of the city', () => {
    const plan = autoWeek([visit('market', { trip: true, day: '2026-12-27' }), ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'].map((n) => visit(n))], days);
    expect(Object.values(plan.days)).not.toContain('2026-12-27');
    expect(plan.days['market']).toBeUndefined();
  });
  it('sends nothing to a day it is closed, even if that opens one more day', () => {
    const plan = autoWeek([visit('castle', { closed: [5] }), visit('plaza')], days);
    expect(plan.days['plaza']).toBe('2026-12-25');
    expect(plan.days['castle']).toBe('2026-12-26');
  });
  it('leaves without a day what never opens in the stay', () => expect(autoWeek([visit('x', { closed: [5] })], ['2026-12-25']).days).toEqual({}));
  it('does not put two meals at the same hour of a day while another is free', () => {
    const plan = autoWeek([visit('lunch', { meal: true, moments: ['noon'] }), visit('grill', { meal: true, moments: ['noon', 'night'] })], days);
    expect(plan.hours).toEqual({ lunch: 'noon', grill: 'night' });
  });
  it('keeps to the good hours of each place', () => expect(autoWeek([visit('view', { moments: ['afternoon'] })], days).hours).toEqual({ view: 'afternoon' }));
});

describe('what is stored', () => {
  it('reads the days defensively', () => {
    expect(parseDays('{"a":"2026-12-25","b":"soon","c":3}')).toEqual({ a: '2026-12-25' });
    expect(parseDays('[1]')).toEqual({});
    expect(parseDays('nonsense')).toEqual({});
    expect(parseDays(null)).toEqual({});
  });
  it('reads the notes defensively', () => {
    expect(parseNotes('[{"id":"1","text":"Buy a hat","day":"x"},{"id":"2","text":" "},null,4]')).toEqual([{ id: '1', text: 'Buy a hat', day: '' }]);
    expect(parseNotes('{}')).toEqual([]);
  });
});
