import { describe, expect, it } from 'vitest';
import { figures } from '@/config/loom';
import { icons } from '@/config/icons';
import { picture, reels, rings, row, stitches, wave } from '@/core/loom/cloth';

describe('cloth', () => {
  it('joins the neighbours of a row into one run', () => {
    expect(stitches([{ figure: ['##.#', '....'], x: 2, y: 1 }])).toBe('M2 1h2v1h-2zM5 1h1v1h-1z');
  });

  it('places figures one after another, in the middle of the height, and says when the row starts again', () => {
    const { placed, width } = row([['###'], ['#', '#', '#']], 2, 3);
    expect(placed.map((p) => [p.x, p.y])).toEqual([[0, 1], [5, 0]]);
    expect(width).toBe(8);
  });

  it('is a picture CSS can read, with its colours kept', () => {
    const url = picture('ns', 4, 2, 3, [{ color: '#fff', d: 'M0 0h1v1h-1z', opacity: 0.5 }]);
    expect(url).toMatch(/^url\("data:image\/svg\+xml,[^"<>#]*"\)$/);
    expect(url).toContain('%23fff');
    expect(url).toContain("width='12' height='6'");
  });

  it('draws rings that are the same seen from any side', () => {
    const r = rings(11);
    expect(r).toEqual([...r].reverse());
    expect(r.map((l) => [...l].reverse().join(''))).toEqual([...r]);
  });

  it('knows digits from what goes between them', () => {
    expect(reels('$1.2').map((x) => x.digit)).toEqual([null, 1, null, 2]);
  });

  it('passes a wave from the touch to the far end and leaves nothing behind', () => {
    expect(wave(0, 0.1)).toBeGreaterThan(0.5);
    expect(wave(1, 0.5)).toBe(0);
    expect(wave(0, 1)).toBe(0);
    expect(wave(1, 1)).toBeCloseTo(0);
  });

  it('has figures and icons that can be drawn', () => {
    for (const [id, f] of Object.entries(figures)) {
      expect(f.every((r) => r.length === f[0]!.length && /^[#.]+$/.test(r)), id).toBe(true);
    }
    for (const [id, i] of Object.entries(icons)) expect('a' in i || 'r' in i, `${id} has a living piece`).toBe(true);
  });
});
