/** The mascot on her way to sleep, as plain numbers: she hops onto her bed, turns round, curls up and shuts her eyes. */
import { arrival, hopAt, type Roam, type RoamConfig, type Spot } from './roam';
import { blend, fromPose, mix, smooth, stand, type Bone, type Posture } from './rig';

export interface SleepConfig {
  hops: RoamConfig;
  round: number;
  settle: number;
  doze: number;
  bed: { sink: number };
  yaw: number;
  curled: Posture;
  lids: number;
}

/** Second at which her eyes are shut and nothing moves any more. */
export const dozedOff = (cfg: SleepConfig, spots: readonly Spot[]): number => arrival(cfg.hops, spots) + cfg.round + cfg.settle + cfg.doze;

export function sleepAt(cfg: SleepConfig, bones: readonly Bone[], spots: readonly Spot[], t: number): Roam & { asleep: boolean } {
  const landed = arrival(cfg.hops, spots);
  if (t < landed) return { ...hopAt(cfg.hops, bones, spots, t), elevation: cfg.hops.elevation, asleep: false };

  const from = hopAt(cfg.hops, bones, spots, landed);
  const turning = smooth((t - landed) / cfg.round);
  const curl = smooth((t - landed - cfg.round) / cfg.settle);
  const shut = smooth((t - landed - cfg.round - cfg.settle) / cfg.doze);
  // she treads the cushion as she turns
  const tread = Math.sin(Math.min(1, (t - landed) / cfg.round) * Math.PI * 6) * Math.sin(turning * Math.PI);
  const sit = blend(fromPose(cfg.hops.poses.land), fromPose({ ...cfg.hops.poses.sit, front: 14 * tread, chest: 10, hind: 6 * tread }), smooth((t - landed) / 0.3));
  const posture = blend(sit, cfg.curled, curl);
  return {
    ...from,
    ...posture,
    yaw: mix(from.yaw, cfg.yaw + 360, turning),
    height: stand(cfg.hops, bones, posture) - cfg.bed.sink * curl,
    lids: mix(1, cfg.lids, shut),
    asleep: t >= dozedOff(cfg, spots),
  };
}
