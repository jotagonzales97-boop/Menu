import { describe, expect, it } from 'vitest';
import { drop, freeSlot, ofDay, parsePlan, put, type Planned } from '@/core/listings/itinerary';

const plan: Planned[] = [
  { name: 'dinner', day: '2026-12-30', slot: 'night' },
  { name: 'museum', day: '2026-12-30', slot: 'morning' },
  { name: 'view', day: '2026-12-31', slot: 'afternoon' },
];
const thing = { moments: [], trip: false, day: '' };

describe('the plan', () => {
  it('reads a day in the order it goes', () => expect(ofDay(plan, '2026-12-30').map((p) => p.name)).toEqual(['museum', 'dinner']));

  it('moves what was already there and takes out what is dropped', () => {
    const moved = put(plan, 'view', '2026-12-30', 'noon');
    expect(moved).toHaveLength(3);
    expect(ofDay(moved, '2026-12-30').map((p) => p.name)).toEqual(['museum', 'view', 'dinner']);
    expect(drop(plan, 'view')).toHaveLength(2);
  });

  it('finds the hour for something new', () => {
    expect(freeSlot({ ...thing, day: '2026-12-30' }, [])).toBe('dated');
    expect(freeSlot({ ...thing, trip: true }, [])).toBe('trip');
    expect(freeSlot({ ...thing, moments: ['morning', 'afternoon'] }, ofDay(plan, '2026-12-30'))).toBe('afternoon');
    expect(freeSlot(thing, ofDay(plan, '2026-12-30'))).toBe('noon');
  });

  it('reads what was stored, and nothing odd', () => {
    expect(parsePlan(JSON.stringify([...plan, { name: 'x', day: 'soon', slot: 'noon' }, null]))).toEqual(plan);
    for (const bad of [null, 'x', '{}', '3']) expect(parsePlan(bad)).toBeNull();
  });
});
