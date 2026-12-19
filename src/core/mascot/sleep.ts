/** The mascot on her way to sleep, as plain numbers: she hops to the last spot, curls up and shuts her eyes. */
import type { Pose } from '../intro/choreography';
import { arrival, roamAt, type Roam, type RoamConfig, type Spot } from './roam';

export interface SleepConfig {
  hops: RoamConfig;
  settle: number;
  doze: number;
  pose: Pose;
  yaw: number;
  head: number;
  lids: number;
  ears: number;
  limbs: number;
  stretch: number;
}

export interface Sleep {
  state: Roam;
  face: { head: number; lids: number };
  asleep: boolean;
}

const smooth = (v: number): number => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Second at which her eyes are shut and nothing moves any more. */
export const dozedOff = (cfg: SleepConfig, spots: readonly Spot[]): number => arrival(cfg.hops, spots) + cfg.settle + cfg.doze;

export function sleepAt(cfg: SleepConfig, spots: readonly Spot[], t: number): Sleep {
  const landed = arrival(cfg.hops, spots);
  if (t < landed) return { state: roamAt(cfg.hops, spots, t), face: { head: 0, lids: 1 }, asleep: false };

  const from = roamAt(cfg.hops, spots, landed - 1e-6);
  const curl = smooth((t - landed) / cfg.settle);
  const shut = smooth((t - landed - cfg.settle) / cfg.doze);
  const pose = Object.fromEntries((Object.keys(cfg.pose) as (keyof Pose)[]).map((k) => [k, mix(from.pose[k], cfg.pose[k], curl)])) as unknown as Pose;
  const last = spots[spots.length - 1]!;
  return {
    state: {
      ...from,
      x: last.x,
      y: last.y,
      pose,
      yaw: mix(from.yaw, cfg.yaw, curl),
      stretch: mix(1, cfg.stretch, curl),
      ears: mix(0, cfg.ears, curl),
      limbs: mix(1, cfg.limbs, curl),
    },
    face: { head: cfg.head * curl, lids: mix(1, cfg.lids, shut) },
    asleep: t >= dozedOff(cfg, spots),
  };
}
