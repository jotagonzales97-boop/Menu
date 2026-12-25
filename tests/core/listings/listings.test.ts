import { describe, expect, it } from 'vitest';
import seed from '@/content/listings.json';
import samples from '@/content/listing-samples.json';
import { check, withCountry } from '@/core/listings/check';
import { blank, parseEntries, parseListing, parseListings, webLink } from '@/core/listings/parse';
import { covers, placeOf, planOn, ranked, reach } from '@/core/listings/rank';
import { dayPlan, parseHours, routeUrl, type Stop } from '@/core/listings/route';
import type { Listing } from '@/core/listings/types';

const today = '2026-12-24';
const make = (id: string, part: Partial<Listing> = {}): Listing => ({ ...blank(id, today), name: id, status: 'live', category: 'eat', ...part });
const names = (list: Listing[]) => list.map((l) => l.id);

describe('reading a listing', () => {
  it('never throws and drops what has no id or name', () => {
    expect(parseListings([null, 3, {}, { id: 'a' }, { id: 'a', name: ' A ' }])).toHaveLength(1);
    expect(parseListings('nonsense')).toEqual([]);
    expect(parseEntries({})).toEqual([]);
  });
  it('gives safe defaults and keeps numbers in range', () => {
    expect(parseListing({ id: 'a', name: 'A', plan: 'gold', status: 'x', boost: 99, stars: -4 })).toMatchObject({ plan: 'free', status: 'pending', boost: 3, stars: 0 });
  });
  it('lets no script in through links or photos', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'https://a.com" onclick="x', 'https://user@evil.com', 'file:///c']) expect(webLink(bad)).toBe('');
    expect(webLink('instagram.com/yo')).toBe('https://instagram.com/yo');
    expect(webLink('http://mio.bo')).toBe('https://mio.bo');
    expect(parseListing({ id: 'a', name: 'A', photo: 'javascript:x' })!.photo).toBe('');
    expect(parseListing({ id: 'a', name: 'A', photo: 'data:image/svg+xml;base64,AAAA' })!.photo).toBe('');
    expect(parseListing({ id: 'a', name: 'A', photo: 'data:image/webp;base64,AAAA' })!.photo).not.toBe('');
  });
  it('reads the listings the site comes with', () => {
    expect(parseListings(seed)).toHaveLength(3);
    const made = parseEntries(samples);
    expect(made).toHaveLength(samples.length);
    expect(made.every((e) => e.listing.sample)).toBe(true);
  });
});

describe('order', () => {
  it('puts who pays first, then the push, then the recommendation', () => {
    const list = [make('free3', { stars: 3, boost: 3 }), make('low', { plan: 'featured', planUntil: today }), make('high', { plan: 'featured', planUntil: today, boost: 2 }), make('cover', { plan: 'cover', planUntil: today }), make('free')];
    expect(names(ranked(list, today))).toEqual(['cover', 'high', 'low', 'free3', 'free']);
    expect(names(covers(list, today))).toEqual(['cover']);
    expect(placeOf(list, 'low', today)).toBe(3);
  });
  it('ends a plan after its last day, and without a date it never starts', () => {
    expect(planOn(make('a', { plan: 'cover', planUntil: '2026-12-23' }), today)).toBe('free');
    expect(planOn(make('a', { plan: 'cover', planUntil: today }), today)).toBe('cover');
    expect(planOn(make('a', { plan: 'cover' }), today)).toBe('free');
  });
  it('hides what is not approved and events that are over', () => {
    const list = [make('p', { status: 'pending' }), make('q', { status: 'paused' }), make('old', { kind: 'event', day: '2026-12-23' }), make('new', { kind: 'event', day: today })];
    expect(names(ranked(list, today))).toEqual(['new']);
    expect(placeOf(list, 'p', today)).toBe(0);
  });
  it('gives equals turns at going first', () => {
    const list = ['a', 'b', 'c', 'd'].map((id) => make(id));
    const firsts = new Set(Array.from({ length: 28 }, (_, i) => ranked(list, `2027-02-${String(i + 1).padStart(2, '0')}`)[0]!.id));
    expect(firsts.size).toBe(4);
  });
  it('counts how many go on to the business', () => {
    expect([reach(0, 0), reach(200, 50), reach(1, 5)]).toEqual([0, 25, 100]);
  });
});

describe('checking the form', () => {
  const contact = { person: 'Ana', phone: '70000000', wants: 'free' as const };
  const good = make('a', { short: 'Algo que contar aqui', address: 'Calle 1' });
  it('accepts a complete one', () => expect(check(good, contact, today)).toEqual({}));
  it('says what is missing', () => {
    expect(check(blank('a', today), { ...contact, person: '', phone: '12' }, today)).toEqual({ name: 'missing', short: 'missing', address: 'missing', person: 'missing', phone: 'phone' });
    expect(check({ ...good, link: 'no vale', whatsapp: '123' }, contact, today)).toEqual({ link: 'link', whatsapp: 'phone' });
    expect(check({ ...good, kind: 'event' }, contact, today)).toEqual({ day: 'missing' });
    expect(check({ ...good, kind: 'event', day: '2020-01-01' }, contact, today)).toEqual({ day: 'past' });
  });
  it('adds the country code to a local mobile only', () => {
    expect(withCountry('7000 0000', '591')).toBe('59170000000');
    expect(withCountry('+44 7700 900123', '591')).toBe('447700900123');
  });
});

describe('route', () => {
  it('ends at the last place and passes through the others', () => {
    expect(routeUrl('m?a=1', [], 9)).toBe('');
    expect(routeUrl('m?a=1', ['A 1'], 9)).toBe('m?a=1&destination=A%201');
    expect(routeUrl('m?a=1', ['A', 'B', 'C', 'D'], 3)).toBe('m?a=1&destination=C&waypoints=A%7CB');
  });

  const stop = (name: string, moments: Stop['moments'] = [], part: Partial<Stop> = {}): Stop => ({ name, moments, day: '', trip: false, ...part });
  const shape = (stops: Stop[], chosen = {}) => dayPlan(stops, chosen).map((p) => [p.slot, ...p.stops.map((s) => s.name)]);
  it('spreads the stops through the day, each at a good hour for it', () => {
    expect(shape([stop('plaza', ['morning', 'noon', 'night']), stop('museum', ['morning']), stop('view', ['afternoon'])])).toEqual([
      ['morning', 'museum'],
      ['noon', 'plaza'],
      ['afternoon', 'view'],
    ]);
    expect(dayPlan([])).toEqual([]);
  });
  it('sets apart what takes a day, what has a date and what has no hour', () => {
    expect(shape([stop('crater', ['morning'], { trip: true }), stop('cafe'), stop('feast', [], { day: today, trip: true })])).toEqual([
      ['any', 'cafe'],
      ['dated', 'feast'],
      ['trip', 'crater'],
    ]);
  });
  it('obeys the hour the visitor picks, and reads it back defensively', () => {
    expect(shape([stop('cafe'), stop('view', ['afternoon'])], { cafe: 'noon', view: 'night' })).toEqual([
      ['noon', 'cafe'],
      ['night', 'view'],
    ]);
    expect(parseHours('{"a":"noon","b":"never","c":3}')).toEqual({ a: 'noon' });
    for (const bad of [null, 'x', '[]', '3', 'null']) expect(parseHours(bad)).toEqual({});
  });
});
