import { describe, expect, it } from 'vitest';
import samples from '@/content/listing-samples.json';
import { amended, changes, isBlocked, sameSender } from '@/core/listings/asks';
import { checkAsk } from '@/core/listings/check';
import { blank, entryOf, parseEntries } from '@/core/listings/parse';
import type { Ask } from '@/core/listings/types';

const today = '2026-12-24';
const listing = { ...blank('uno', today), name: 'Uno', short: 'Quince letras o algo mas', address: 'Calle 1', status: 'live' as const, plan: 'cover' as const, stars: 2 };
const ask: Ask = { id: 'p', kind: 'edit', person: 'Ana', phone: '70000000', note: '', proposal: { ...listing, address: 'Calle 2' }, sentAt: today };

describe('requests about a listing', () => {
  it('a correction never touches what belongs to the team', () => {
    const cheat = { ...listing, name: 'Dos', plan: 'free' as const, stars: 3, boost: 3, status: 'pending' as const, id: 'otro' };
    expect(changes(listing, cheat)).toEqual(['name']);
    expect(amended(listing, cheat)).toEqual({ ...listing, name: 'Dos' });
  });
  it('says what is missing for each kind', () => {
    expect(checkAsk(ask, listing, today)).toEqual({});
    expect(checkAsk({ ...ask, proposal: listing }, listing, today)).toEqual({ note: 'same' });
    expect(checkAsk({ ...ask, proposal: { ...listing, name: '' } }, listing, today)).toEqual({ name: 'missing' });
    expect(checkAsk({ ...ask, kind: 'remove', person: '', proposal: null }, listing, today)).toEqual({ person: 'missing' });
    expect(checkAsk({ ...ask, kind: 'report', person: '', phone: '', proposal: null }, listing, today)).toEqual({ note: 'missing' });
    expect(checkAsk({ ...ask, kind: 'report', note: 'cerrado', phone: '12', proposal: null }, listing, today)).toEqual({ phone: 'phone' });
  });
  it('knows whether it comes from the same number, and which numbers are blocked', () => {
    const entry = entryOf(listing, { person: 'Ana', phone: '70000000', wants: 'free' });
    expect(sameSender(ask, entry)).toBe(true);
    expect(sameSender({ ...ask, phone: '' }, { ...entry, contact: { ...entry.contact, phone: '' } })).toBe(false);
    expect(isBlocked([entry], '70000000')).toBe(false);
    const blocked = { ...entry, listing: { ...listing, status: 'blocked' as const } };
    expect(isBlocked([blocked], '70000000')).toBe(true);
    expect(isBlocked([{ ...blocked, contact: { ...blocked.contact, phone: '' } }], '')).toBe(false);
  });
  it('drops broken requests and keeps those of the samples', () => {
    expect(parseEntries([{ listing, asks: [null, {}, { id: 'x', kind: 'zzz' }] }])[0]!.asks).toMatchObject([{ id: 'x', kind: 'report', proposal: null }]);
    expect(parseEntries(samples).flatMap((e) => e.asks)).toHaveLength(2);
  });
});
