import { describe, expect, it } from 'vitest';
import { accessFor, distanceM, inZones, type Zone } from '@/core/geo';

const cafe: Zone = { id: 'cafe', lat: -16.5, lon: -68.15, radiusM: 60 };
const school: Zone = { id: 'school', lat: -16.502, lon: -68.152, radiusM: 80 };

describe('geo', () => {
  it('measures distance in metres', () => {
    expect(distanceM(cafe, cafe)).toBe(0);
    // 0.001 degrees of latitude is about 111 m
    expect(distanceM({ lat: 0, lon: 0 }, { lat: 0.001, lon: 0 })).toBeGreaterThan(110);
    expect(distanceM({ lat: 0, lon: 0 }, { lat: 0.001, lon: 0 })).toBeLessThan(112);
  });

  it('is inside a zone at its centre and outside far away', () => {
    expect(inZones({ ...cafe, accuracyM: 5 }, [cafe], 0)).toBe(true);
    expect(inZones({ lat: -16.51, lon: -68.15, accuracyM: 5 }, [cafe], 0)).toBe(false);
  });

  it('accepts either zone', () => {
    expect(inZones({ lat: school.lat, lon: school.lon, accuracyM: 5 }, [cafe, school], 0)).toBe(true);
  });

  it('gives a poor fix a limited benefit of the doubt', () => {
    // about 100 m north of the cafe: outside the 60 m circle
    const near = { lat: cafe.lat + 0.0009, lon: cafe.lon };
    expect(inZones({ ...near, accuracyM: 5 }, [cafe], 50)).toBe(false);
    expect(inZones({ ...near, accuracyM: 45 }, [cafe], 50)).toBe(true);
    // a wild accuracy figure never opens the area beyond the cap
    expect(inZones({ ...near, accuracyM: 5000 }, [cafe], 30)).toBe(false);
  });

  it('opens ordering to everybody while no zone is configured', () => {
    expect(accessFor(null, 'denied', [], 50)).toBe('allowed');
  });

  it('explains why there is no position, and refuses', () => {
    expect(accessFor(null, 'denied', [cafe], 50)).toBe('denied');
    expect(accessFor(null, null, [cafe], 50)).toBe('unavailable');
    expect(accessFor({ lat: 10, lon: 10, accuracyM: 5 }, null, [cafe], 50)).toBe('outside');
    expect(accessFor({ ...cafe, accuracyM: 5 }, null, [cafe], 50)).toBe('allowed');
  });
});
