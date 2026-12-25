import { describe, expect, it } from 'vitest';
import { feasts, places } from '@/config/explore';
import { exploreText } from '@/config/strings/explore';
import { facts } from '@/config/strings/facts';
import { guideText } from '@/config/strings/guide';

describe('places, feasts and their facts', () => {
  const written = [...guideText.alma.places, ...guideText.alma.trips].map((p) => p.photo as string);
  it('files every place that is written, and writes every place that is filed', () => expect(Object.keys(places).sort()).toEqual([...written].sort()));
  it('has a text for every feast', () => expect(feasts.map((f) => f.id).sort()).toEqual(Object.keys(exploreText.agenda.feasts).sort()));
  it('has facts only of what exists', () => {
    const known = new Set<string>([...written, ...feasts.map((f) => f.id)]);
    expect(Object.keys(facts).filter((k) => !known.has(k))).toEqual([]);
  });
  // the route and what was passed are kept by name
  it('gives no two things the same name', () => {
    const names = [...guideText.alma.places, ...guideText.alma.trips, ...Object.values(exploreText.agenda.feasts)].map((x) => x.name);
    expect(new Set(names).size).toBe(names.length);
  });
});
