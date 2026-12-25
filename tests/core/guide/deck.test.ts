import { describe, expect, it } from 'vitest';
import { fold, parseSaved } from '@/core/guide/deck';

describe('what the guide shares', () => {
  it('compares words without accents or capitals', () => expect(fold('  Cráter ')).toBe('crater'));

  it('reads the kept list defensively', () => {
    expect(parseSaved('["a","a",3]')).toEqual(['a']);
    expect(parseSaved('nonsense')).toEqual([]);
    expect(parseSaved('{"a":1}')).toEqual([]);
    expect(parseSaved(null)).toEqual([]);
  });
});
