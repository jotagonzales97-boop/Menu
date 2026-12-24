import { describe, expect, it } from 'vitest';
import { sleep } from '@/config/sleep';
import { arrival } from '@/core/mascot/roam';
import { dozedOff, sleepAt } from '@/core/mascot/sleep';
import { model } from './model';

const spots = [-100, 20, 110, 200].map((x) => ({ x, y: 300, scale: 1 }));
const at = (t: number) => sleepAt(sleep, model.bones, spots, t);

describe('the mascot going to sleep', () => {
  it('comes in from the left, awake', () => {
    const start = at(0);
    expect([start.x, start.lids, start.asleep]).toEqual([-100, 1, false]);
  });

  it('ends curled in her bed with her eyes nearly shut', () => {
    const end = at(dozedOff(sleep, spots) + 5);
    expect([end.asleep, end.x, end.y, end.lids]).toEqual([true, 200, 300, sleep.lids]);
    expect(end.pitch).toBeCloseTo(sleep.curled.pitch);
    expect(end.turns['cola_1']![2]).toBeCloseTo(sleep.curled.turns['cola_1']![2]!);
  });

  it('turns round and lies down without a jump', () => {
    const landed = arrival(sleep.hops, spots);
    let before = at(landed);
    for (let t = landed + 0.01; t < dozedOff(sleep, spots); t += 0.01) {
      const now = at(t);
      expect(Math.abs(now.yaw - before.yaw)).toBeLessThan(6);
      expect(Math.abs(now.height - before.height)).toBeLessThan(0.12);
      before = now;
    }
  });
});
