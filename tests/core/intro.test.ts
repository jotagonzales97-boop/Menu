import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { intro } from '@/config/intro';
import { frameAt, turnY, type Vec3 } from '@/core/intro/choreography';
import { parseModel } from '@/core/intro/model';

const file = fs.readFileSync('src/assets/intro/chinchilla.bin');
const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const eye: Vec3 = [-0.7, 1.6, -0.3];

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

  it('gives nothing for a broken file', () => {
    expect(parseModel(new ArrayBuffer(2))).toBeNull();
    expect(parseModel(buffer.slice(0, 4000))).toBeNull();
  });
});

describe('intro choreography', () => {
  it('starts as the logo: at rest, in profile, camera straight ahead', () => {
    const f = frameAt(intro, 0, 16 / 9, eye);
    expect(f.position).toEqual([0, 0, 0]);
    expect(f.yaw).toBe(0);
    expect(f.camera.position[0]).toBeCloseTo(f.camera.target[0]);
    expect([f.flash, f.opacity]).toEqual([0, 1]);
  });

  it('keeps the mascot above the floor and moving without jumps', () => {
    let last = frameAt(intro, 0, 0.46, eye);
    for (let t = 0.02; t < intro.leap.from; t += 0.02) {
      const f = frameAt(intro, t, 0.46, eye);
      expect(f.position[1]).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(f.position[0] - last.position[0], f.position[2] - last.position[2])).toBeLessThan(0.2);
      last = f;
    }
  });

  it('ends with the eye against the lens, all white, then gone', () => {
    const f = frameAt(intro, intro.leap.to, 0.46, eye);
    const at = turnY(eye, f.yaw).map((v, i) => v + f.position[i]!);
    expect(Math.hypot(...at.map((v, i) => v - f.camera.position[i]!))).toBeLessThan(0.2);
    expect(f.flash).toBe(1);
    expect(frameAt(intro, intro.leap.end, 0.46, eye).opacity).toBe(0);
  });
});
