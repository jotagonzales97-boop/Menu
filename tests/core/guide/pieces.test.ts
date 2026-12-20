import { describe, expect, it } from 'vitest';
import { pieces } from '../../../src/core/guide/pieces';

describe('pieces', () => {
  it('cuts only between sentences and keeps every word', () => {
    const text = 'Uno dos tres. Cuatro cinco. Seis siete ocho nueve. Diez.';
    const out = pieces([text], 30, 30);
    expect(out).toEqual(['Uno dos tres. Cuatro cinco.', 'Seis siete ocho nueve. Diez.']);
    expect(out.join(' ')).toBe(text);
  });
  it('gives the first bite its own, smaller room', () => {
    expect(pieces(['Aaaa. Bbbb. Cccc. Dddd.'], 6, 12)).toEqual(['Aaaa.', 'Bbbb. Cccc.', 'Dddd.']);
  });
  it('never joins two paragraphs and leaves a long sentence whole', () => {
    expect(pieces(['A.', 'Una frase mucho mas larga que su sitio.'], 10, 10)).toEqual(['A.', 'Una frase mucho mas larga que su sitio.']);
    expect(pieces([], 10, 10)).toEqual([]);
  });
});
