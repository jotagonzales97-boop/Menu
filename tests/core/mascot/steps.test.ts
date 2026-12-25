import { describe, expect, it } from 'vitest';
import { sleep } from '@/config/sleep';
import { inRoom, pawAt, rest, tread } from '@/core/mascot/steps';
import { model } from './model';

const TOTAL = 218;
const flat = () => 0;
const cfg = sleep.tread;
const at = (now: number) => ({ ...tread(cfg, sleep.hops, model.bones, flat, now, TOTAL, 1, 0), yaw: 164 + now });
const heel = model.bones.find((b) => b.name === 'pie_L')!.head;
const finger = sleep.hops.contacts.find((c) => c.bone === 'mano_L')!;

const PAWS = [
  { name: 'hindL', bone: 'pie_L', point: heel, lift: cfg.lift.hind },
  { name: 'hindR', bone: 'pie_R', point: [heel[0]!, heel[1]!, -heel[2]!], lift: cfg.lift.hind },
  { name: 'frontL', bone: 'mano_L', point: [finger.x, finger.y, 0.19], lift: cfg.lift.front },
  { name: 'frontR', bone: 'mano_R', point: [finger.x, finger.y, -0.19], lift: cfg.lift.front },
] as const;

describe('the mascot treading round', () => {
  it('starts and ends with every paw straight under her', () => {
    for (const { name } of PAWS) {
      expect(pawAt(cfg, cfg.order[name], 0, TOTAL)).toEqual({ at: 0, air: 0 });
      expect(pawAt(cfg, cfg.order[name], TOTAL, TOTAL).at).toBeCloseTo(TOTAL);
    }
  });

  it.each(PAWS)('$name stays where it was put until it is lifted, and steps on', ({ name, bone, point }) => {
    let slid = 0;
    let steps = 0;
    for (let now = 0; now < TOTAL; now++) {
      const [a, b] = [pawAt(cfg, cfg.order[name], now, TOTAL).air, pawAt(cfg, cfg.order[name], now + 1, TOTAL).air];
      const [from, to] = [inRoom(sleep.hops, model.bones, at(now), bone, point), inRoom(sleep.hops, model.bones, at(now + 1), bone, point)];
      if (a < 1e-9 && b < 1e-9) slid = Math.max(slid, Math.hypot(to[0] - from[0], to[2] - from[2]));
      if (a < 1e-9 && b > 1e-9) steps++;
    }
    expect(slid).toBeLessThan(0.012);
    expect(steps).toBeGreaterThanOrEqual(3);
  });

  it('never has more than two paws in the air, nor any under the floor', () => {
    for (let now = 0; now <= TOTAL; now += 2) {
      expect(PAWS.filter(({ name }) => pawAt(cfg, cfg.order[name], now, TOTAL).air > 0.01).length).toBeLessThanOrEqual(2);
      for (const { bone, point } of PAWS) expect(inRoom(sleep.hops, model.bones, at(now), bone, point)[1]).toBeGreaterThan(-0.03);
    }
  });

  it('measures how far to raise her as the hop does when she is not bent sideways', () => {
    expect(rest(sleep.hops, model.bones, { pitch: 0, turns: {} })).toBeCloseTo(0);
  });
});
