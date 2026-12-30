import { describe, expect, it } from 'vitest';
import { sleep } from '@/config/sleep';
import { arrival } from '@/core/mascot/roam';
import { dozedOff, give, sleepAt } from '@/core/mascot/sleep';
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
    const most = { yaw: 0, height: 0, joint: 0 };
    for (let t = landed + 0.01; t < dozedOff(sleep, spots); t += 0.01) {
      const now = at(t);
      most.yaw = Math.max(most.yaw, Math.abs(now.yaw - before.yaw));
      most.height = Math.max(most.height, Math.abs(now.height - before.height));
      for (const [bone, turn] of Object.entries(now.turns)) turn.forEach((v, i) => (most.joint = Math.max(most.joint, Math.abs((v ?? 0) - (before.turns[bone]?.[i] ?? 0)))));
      before = now;
    }
    expect(most.yaw).toBeLessThan(2);
    expect(most.height).toBeLessThan(0.03);
    expect(most.joint).toBeLessThan(9);
    // every hundredth of a second of the whole scene: on a busy computer it needs more than the usual 5 s
  }, 30000);

  it('presses the cushion as she lands on it, and it settles under her', () => {
    expect([give(-1), give(0)]).toEqual([0, 0]);
    expect(Math.max(...[0.05, 0.1, 0.15].map(give))).toBeGreaterThan(1.05);
    expect(give(2)).toBeCloseTo(1, 3);
    expect([at(0).press, at(0).dusk]).toEqual([0, 0]);
    expect(at(dozedOff(sleep, spots)).dusk).toBeCloseTo(1);
  });
});
