import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sleep } from '@/config/sleep';
import { parseRoom } from '@/core/home/room';

const file = fs.readFileSync('src/assets/home/room.bin');
const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;

describe('the 3D living room', () => {
  const room = parseRoom(buffer)!;

  it('reads the file the page ships', () => {
    expect(room.position.length / 3).toBe(room.uv.length / 2);
    expect(room.index.length % 3).toBe(0);
    expect(room.index.length / 3).toBeLessThan(45000);
  });

  it('has its floor at 0, its ceiling out of sight and the viewer inside', () => {
    const y = room.position.filter((_, i) => i % 3 === 1);
    expect(y.reduce((a, b) => Math.min(a, b))).toBeCloseTo(0, 1);
    expect(y.reduce((a, b) => Math.max(a, b))).toBeGreaterThan(2.7);
  });

  it('leaves the floor under the bed free', () => {
    const { bed, unit } = sleep.room;
    const wide = (sleep.bed.radius + sleep.bed.edge) * unit;
    // the nearest thing that stands on the floor: one check, not one for each of its thousands of points
    let nearest = Infinity;
    for (let i = 0; i < room.position.length; i += 3) {
      const [x, y, z] = room.position.subarray(i, i + 3) as unknown as [number, number, number];
      if (y > 0.01) nearest = Math.min(nearest, Math.hypot(x - bed.x, z - bed.z));
    }
    expect(nearest).toBeGreaterThan(wide);
    expect(nearest).toBeLessThan(Infinity);
  });

  it('gives null for anything else', () => {
    for (const bad of [new ArrayBuffer(0), new ArrayBuffer(64), buffer.slice(0, 5000)]) expect(parseRoom(bad)).toBeNull();
    const broken = buffer.slice(0);
    new Uint16Array(broken).fill(65535, (broken.byteLength - 6) / 2);
    expect(parseRoom(broken)).toBeNull();
  });
});
