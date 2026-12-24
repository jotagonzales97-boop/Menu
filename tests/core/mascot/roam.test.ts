import { describe, expect, it } from 'vitest';
import { roam } from '@/config/roam';
import { stand } from '@/core/mascot/rig';
import { arrival, roamAt, type Spot } from '@/core/mascot/roam';
import { model } from './model';

const { bones } = model;
const spots: Spot[] = [
  { x: 500, y: 80, scale: 0.2 },
  { x: 400, y: 200, scale: 0.5 },
  { x: 900, y: 600, scale: 1 },
];
const ring = { x: 200, y: 40 };
const end = arrival(roam, spots);
const at = (t: number) => roamAt(roam, bones, spots, ring, t);
const cycle = roam.lap.takes + roam.stop.takes;

describe('mascot roaming the home page', () => {
  it('starts as the logo and lands in front of the photos', () => {
    const first = at(0);
    expect([first.x, first.y, first.scale, first.yaw, first.elevation + 0]).toEqual([500, 80, 0.2, 0, 0]);
    const landed = at(end);
    expect([landed.x, landed.y, landed.scale]).toEqual([900, 600, 1]);
  });

  it('moves without teleporting, on her way and on her rounds', () => {
    // the jumps that go over the limit, collected: thousands of single expects are slow
    const jumps: string[] = [];
    let before = at(0);
    for (let t = 0.01; t < end + cycle * 1.2; t += 0.01) {
      const now = at(t);
      if (!(Math.hypot(now.x - before.x, now.y - before.y) < 60)) jumps.push(`place at ${t}`);
      for (const [name, [, z]] of Object.entries(now.turns)) if (!(Math.abs(z - (before.turns[name]?.[1] ?? 0)) < 25)) jumps.push(`${name} at ${t}`);
      if (!(Math.abs(Math.sin(((now.yaw - before.yaw) * Math.PI) / 360)) < 0.1)) jumps.push(`heading at ${t}`);
      before = now;
    }
    expect(jumps).toEqual([]);
  });

  it('goes behind the photos, smaller, and comes back to the front', () => {
    const half = at(end + roam.lap.takes / 2);
    expect(half.behind).toBe(true);
    expect(half.y).toBeCloseTo(600 - 2 * ring.y);
    expect(half.scale).toBeCloseTo(1 - roam.lap.far);
    const back = at(end + roam.lap.takes);
    expect([back.behind, Math.round(back.x), Math.round(back.y)]).toEqual([false, 900, 600]);
  });

  it('stops in front, looks and blinks', () => {
    const look = at(end + roam.lap.takes + roam.stop.takes / 2);
    expect(look.x).toBe(900);
    expect(look.turns['cabeza']![0]).toBeLessThan(-20);
    expect(at(end + roam.lap.takes + roam.stop.blinks[0]!).lids).toBeLessThan(0.2);
  });

  it('never puts a paw through the floor', () => {
    for (let t = end; t < end + cycle; t += 0.02) {
      const p = at(t);
      expect(p.height).toBeGreaterThanOrEqual(stand(roam, bones, p) - 1e-9);
    }
  });
});
