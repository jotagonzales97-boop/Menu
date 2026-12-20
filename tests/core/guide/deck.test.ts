import { describe, expect, it } from 'vitest';
import { fold, parseSaved, remaining } from '@/core/guide/deck';

const cards = [
  { name: 'Plaza', kind: 'Parque', text: 'Corazón', in: ['free'] },
  { name: 'Museo', kind: 'Historia', text: 'Patio', in: ['museum'] },
];

describe('guide deck', () => {
  it('filters by category, search without accents, and what was already decided', () => {
    expect(remaining(cards, 'all', '', []).map((c) => c.name)).toEqual(['Plaza', 'Museo']);
    expect(remaining(cards, 'museum', '', []).map((c) => c.name)).toEqual(['Museo']);
    expect(remaining(cards, 'all', 'corazon', []).map((c) => c.name)).toEqual(['Plaza']);
    expect(remaining(cards, 'all', '', ['Plaza']).map((c) => c.name)).toEqual(['Museo']);
    expect(fold('  Cráter ')).toBe('crater');
  });

  it('reads the kept list defensively', () => {
    expect(parseSaved('["a","a",3]')).toEqual(['a']);
    expect(parseSaved('nonsense')).toEqual([]);
    expect(parseSaved('{"a":1}')).toEqual([]);
    expect(parseSaved(null)).toEqual([]);
  });
});
