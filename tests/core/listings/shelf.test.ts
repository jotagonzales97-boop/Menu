import { describe, expect, it } from 'vitest';
import { ANYTHING, deal, fitting, pile, type Thing } from '@/core/listings/shelf';

const thing = (name: string, part: Partial<Thing> = {}): Thing => ({ name, kind: '', short: '', shelves: ['see'], moments: [], free: false, family: false, day: '', guest: false, ...part });
const names = (list: Thing[]) => list.map((t) => t.name);
const today = '2026-12-25';
const until = '2027-01-08';

describe('what fits', () => {
  const all = [thing('Mirador', { free: true, moments: ['afternoon'] }), thing('Cráter', { shelves: ['trip'], moments: ['morning'], kind: 'Senderismo' }), thing('Feria', { shelves: ['fest', 'eat'], family: true })];
  it('gives everything when nothing is asked', () => expect(fitting(all, ANYTHING)).toHaveLength(3));
  it('files a thing in more than one place', () => {
    expect(names(fitting(all, { ...ANYTHING, shelf: 'fest' }))).toEqual(['Feria']);
    expect(names(fitting(all, { ...ANYTHING, shelf: 'eat' }))).toEqual(['Feria']);
  });
  it('keeps what has no hour at any hour', () => expect(names(fitting(all, { ...ANYTHING, when: 'afternoon' }))).toEqual(['Mirador', 'Feria']));
  it('joins the wishes, and searches the kind without accents', () => {
    expect(names(fitting(all, { ...ANYTHING, free: true, family: true }))).toEqual([]);
    expect(names(fitting(all, { ...ANYTHING, query: 'CRATER' }))).toEqual(['Cráter']);
    expect(names(fitting(all, { ...ANYTHING, query: 'sender' }))).toEqual(['Cráter']);
  });
});

describe('the pile', () => {
  it('deals one guest in every four and loses none', () => {
    expect(deal(['a', 'b', 'c', 'd', 'e', 'f', 'g'], ['X', 'Y'], 4)).toEqual(['a', 'b', 'c', 'X', 'd', 'e', 'f', 'Y', 'g']);
    expect(deal(['a'], ['X', 'Y'], 4)).toEqual(['a', 'X', 'Y']);
    expect(deal([], [], 4)).toEqual([]);
  });
  const feast = (name: string, day: string) => thing(name, { shelves: ['fest'], day });
  const all = [thing('ad', { guest: true }), thing('a'), thing('b'), thing('c'), feast('may', '2027-05-25'), feast('sunday', '2026-12-27'), feast('now', today)];
  it('opens with today, brings in what is near and leaves what is far in its category', () => {
    expect(names(pile(all, ANYTHING, today, until, 4))).toEqual(['now', 'a', 'b', 'ad', 'sunday', 'c']);
  });
  it('gives the feasts by date, however far', () => expect(names(pile(all, { ...ANYTHING, shelf: 'fest' }, today, until, 4))).toEqual(['now', 'sunday', 'may']));
  it('puts who pays first in its category, and finds what is far by its name', () => {
    expect(names(pile(all, { ...ANYTHING, shelf: 'see' }, today, until, 4))[0]).toBe('ad');
    expect(names(pile(all, { ...ANYTHING, query: 'may' }, today, until, 4))).toEqual(['may']);
  });
});
