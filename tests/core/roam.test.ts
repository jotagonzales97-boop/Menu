import { describe, expect, it } from 'vitest';
import { roam } from '@/config/roam';
import { arrival, roamAt, type Spot } from '@/core/mascot/roam';

const spots: Spot[] = [
  { x: 500, y: 80, scale: 0.2 },
  { x: 400, y: 200, scale: 0.5 },
  { x: 900, y: 600, scale: 1 },
];
const end = arrival(roam, spots);

describe('mascot roaming the home page', () => {
  it('starts as the logo and ends on its spot', () => {
    const first = roamAt(roam, spots, 0);
    expect([first.x, first.y, first.scale, first.yaw, first.elevation + 0]).toEqual([500, 80, 0.2, 0, 0]);
    const last = roamAt(roam, spots, end + 3);
    expect([last.x, last.y, last.scale, last.yaw]).toEqual([900, 600, 1, roam.yaw.right]);
  });

  it('arrives without teleporting', () => {
    let before = roamAt(roam, spots, 0);
    for (let t = 0.01; t < end + 1; t += 0.01) {
      const now = roamAt(roam, spots, t);
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(60);
      expect(Math.abs(now.pose.hind - before.pose.hind)).toBeLessThan(25);
      before = now;
    }
  });

  it('gallops in a seamless loop, stretching out and gathering', () => {
    const at = (k: number) => roamAt(roam, spots, end + 1 + k * roam.run.period);
    expect(at(1).pose.front).toBeCloseTo(at(0).pose.front);
    const lengths = Array.from({ length: 20 }, (_, i) => at(i / 20).stretch);
    expect(Math.max(...lengths)).toBeGreaterThan(1.1);
    expect(Math.min(...lengths)).toBeLessThan(0.9);
  });
});
