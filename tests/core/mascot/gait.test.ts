import { describe, expect, it } from 'vitest';
import { roam } from '@/config/roam';
import { gallop } from '@/core/mascot/gait';
import { placed } from '@/core/mascot/rig';
import { model } from './model';

const { bones } = model;
const head = (name: string) => bones.find((b) => b.name === name)!.head;
const strides = Array.from({ length: 40 }, (_, i) => i / 40);

describe('the gallop', () => {
  it('puts each heel where its path says, whatever the back is doing', () => {
    for (const { at, step } of roam.gait.hind) {
      const p = gallop(roam.gait, bones, at);
      const hip = placed(roam.middle, bones, p, 'muslo_L', head('muslo_L')[0]!, head('muslo_L')[1]!);
      const heel = placed(roam.middle, bones, p, 'pie_L', head('pie_L')[0]!, head('pie_L')[1]!);
      expect(heel[0] - hip[0]).toBeCloseTo(step[0], 2);
      expect(heel[1] - hip[1]).toBeCloseTo(step[1], 2);
    }
  });

  it('has no seam and no jerk', () => {
    const turns = (k: number) => Object.values(gallop(roam.gait, bones, k).turns).map((v) => v[1]);
    turns(0).forEach((v, i) => expect(turns(1)[i]).toBeCloseTo(v));
    for (const k of strides) turns(k).forEach((v, i) => expect(Math.abs(turns(k + 0.01)[i]! - v)).toBeLessThan(12));
  });

  it('stretches out and gathers', () => {
    const reach = strides.map((k) => {
      const p = gallop(roam.gait, bones, k);
      return placed(roam.middle, bones, p, 'pie_L', ...roam.gait.toe)[0] - placed(roam.middle, bones, p, 'mano_L', ...roam.gait.finger)[0];
    });
    expect(Math.max(...reach)).toBeGreaterThan(2);
    // gathered, the hind paws land ahead of the front ones
    expect(Math.min(...reach)).toBeLessThan(0);
  });
});
