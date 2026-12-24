import { describe, expect, it } from 'vitest';
import { intro } from '@/config/intro';
import { frameAt, turnY } from '@/core/intro/choreography';
import { parseModel } from '@/core/intro/model';
import { curve } from '@/core/mascot/curve';
import { buffer } from './mascot/model';

describe('intro model', () => {
  it('reads the bundled mascot', () => {
    const model = parseModel(buffer)!;
    expect(model.bones.map((b) => b.name)).toContain('cabeza');
    for (const p of model.parts) {
      const verts = p.position.length / 3;
      expect(p.skinIndex.length).toBe(verts * 4);
      expect(Math.max(...p.skinIndex)).toBeLessThan(model.bones.length);
      expect(p.index.reduce((m, i) => Math.max(m, i), 0)).toBeLessThan(verts);
      expect(p.skinWeight[0]! + p.skinWeight[1]!).toBe(255);
    }
  });

  it('mirrors what comes in pairs, bones and all', () => {
    const { parts, bones } = parseModel(buffer)!;
    const [l, r] = ['anca_L', 'anca_R'].map((n) => parts.find((p) => p.name === n)!);
    expect(r!.position[2]).toBe(-l!.position[2]!);
    expect([l, r].map((p) => bones[p!.skinIndex[0]!]!.name)).toEqual(['muslo_L', 'muslo_R']);
  });

  it('gives nothing for a broken file', () => {
    expect(parseModel(new ArrayBuffer(2))).toBeNull();
    expect(parseModel(buffer.slice(0, 4000))).toBeNull();
  });
});

describe('intro choreography', () => {
  const { bones } = parseModel(buffer)!;
  const at = (t: number, aspect = 0.46) => frameAt(intro, t, aspect, bones);

  it('starts as the logo: at rest, in profile, camera straight ahead', () => {
    const f = at(0, 16 / 9);
    expect(f.position.map((v) => v + 0)).toEqual([0, 0, 0]);
    expect([f.yaw + 0, f.pitch + 0]).toEqual([0, 0]);
    expect(f.camera.position[0]).toBeCloseTo(f.camera.target[0]);
    expect([f.flash, f.opacity]).toEqual([0, 1]);
  });

  it('bounds without sinking, teleporting or stopping dead', () => {
    let last = at(0);
    for (let t = 0.01; t < intro.finale.to; t += 0.01) {
      const f = at(t);
      expect(f.height).toBeGreaterThanOrEqual(0);
      expect(f.position[1]).toBeGreaterThan(-0.3);
      expect(Math.hypot(...f.position.map((v, i) => v - last.position[i]!))).toBeLessThan(0.16);
      expect(Math.abs(f.pitch - last.pitch)).toBeLessThan(0.12);
      last = f;
    }
  });

  it('flies higher the longer it stays in the air', () => {
    const [first, second] = [intro.hops[0]!, intro.hops[1]!];
    const top = (hop: typeof first) => at((hop.from + hop.to) / 2).height;
    expect(top(first)).toBeCloseTo((intro.gravity * (first.to - first.from) ** 2) / 8);
    expect(top(first)).toBeGreaterThan(top(second));
  });

  it('keeps a smooth curve through its points', () => {
    const points = [[0, 0], [1, 1], [2, 1], [3, 3]];
    expect([curve(points, 1), curve(points, 1.5), curve(points, 9)]).toEqual([1, 1, 3]);
  });

  it('never leaves the floor except in a hop: no dive at the camera', () => {
    for (let t = 0; t < intro.finale.to; t += 0.01) {
      if (!intro.hops.some((h) => t > h.from && t < h.to)) expect(at(t).height).toBe(0);
    }
  });

  it('hops the way she faces, never on the spot', () => {
    for (const hop of intro.hops) {
      const [a, b] = [at(hop.from), at(hop.to)];
      const gone = [b.position[0] - a.position[0], b.position[2] - a.position[2]] as const;
      expect(Math.hypot(...gone)).toBeGreaterThan(0.7);
      const [fx, , fz] = turnY([-1, 0, 0], b.yaw);
      expect((gone[0] * fx + gone[1] * fz) / Math.hypot(...gone)).toBeGreaterThan(0.85);
    }
  });

  it('ends with the camera up to her eye, all white, then gone', () => {
    const f = at(intro.finale.to);
    const gap = Math.hypot(...f.camera.position.map((v, i) => v - f.camera.target[i]!));
    expect(gap).toBeCloseTo(intro.finale.near, 1);
    expect(f.flash).toBe(1);
    expect(at(intro.finale.end).opacity).toBe(0);
  });
});
