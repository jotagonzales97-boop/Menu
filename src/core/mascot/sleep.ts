/**
 * The mascot on her way to sleep, as plain numbers: she hops onto her bed, treads round on it sniffing the cushion,
 * lets herself down (rump, chest, head, tail) and shuts her eyes.
 */
import { curve } from './curve';
import { arrival, hopAt, type Roam, type RoamConfig, type Spot } from './roam';
import { blend, mix, smooth, type Bone, type Posture } from './rig';
import { rest, tread, type TreadConfig } from './steps';

export interface SleepConfig {
  hops: RoamConfig;
  /** Seconds after landing and share of the way round; the last one is when she stops. */
  round: readonly (readonly [number, number])[];
  turns: number;
  bend: number;
  tread: TreadConfig;
  settle: number;
  /** When each part of her goes down, as shares of `settle`: from, to. */
  down: { rump: Span; chest: Span; head: Span; tail: Span };
  wriggle: number;
  doze: number;
  bed: { radius: number; seat: number; sink: number };
  yaw: number;
  curled: Posture;
  lids: number;
}
type Span = readonly [number, number];

export interface Asleep extends Roam {
  asleep: boolean;
  /** How far the lights of the room have gone down, 0 to 1. */
  dusk: number;
  /** How pressed the cushion is under her: it gives as she lands on it, springs back and settles. */
  press: number;
}

/** A cushion under a weight that falls on it: a spring that loses strength. */
export const give = (since: number): number => (since <= 0 ? 0 : 1 - Math.exp(-since * 7) * (Math.cos(since * 24) - 1.5 * Math.sin(since * 24)));

/** Seconds from landing until she lets herself down. */
const rounds = (cfg: SleepConfig): number => cfg.round[cfg.round.length - 1]![0];

/** Second at which her eyes are shut and nothing moves any more. */
export const dozedOff = (cfg: SleepConfig, spots: readonly Spot[]): number => arrival(cfg.hops, spots) + rounds(cfg) + cfg.settle + cfg.doze;

/** Which part of her a bone belongs to, for lying down. */
const partOf = (bone: string): keyof SleepConfig['down'] =>
  bone.startsWith('cola') ? 'tail' : /^(cabeza|oreja|ojo)/.test(bone) ? 'head' : /^(pecho|brazo|mano)/.test(bone) ? 'chest' : 'rump';

export function sleepAt(cfg: SleepConfig, bones: readonly Bone[], spots: readonly Spot[], t: number): Asleep {
  const landed = arrival(cfg.hops, spots);
  if (t < landed) return { ...hopAt(cfg.hops, bones, spots, t), elevation: cfg.hops.elevation, asleep: false, dusk: 0, press: 0 };

  const from = hopAt(cfg.hops, bones, spots, landed);
  const since = t - landed;
  const total = cfg.yaw + 360 * cfg.turns - from.yaw;
  const lying = Math.max(0, since - rounds(cfg)) / cfg.settle;
  const asleep = t >= dozedOff(cfg, spots);
  const dusk = smooth(lying / (1 + cfg.doze / cfg.settle));
  const press = give(since);
  if (lying >= 1) {
    const lids = mix(0.6, cfg.lids, smooth((lying - 1) * (cfg.settle / cfg.doze)));
    return { ...from, ...cfg.curled, yaw: from.yaw + total, height: rest(cfg.hops, bones, cfg.curled) - cfg.bed.sink, lids, asleep, dusk, press };
  }
  const way = (s: number): number => curve(cfg.round, Math.min(rounds(cfg), Math.max(0, s))) * total;
  const now = way(since);
  // head and back bend into the turn a little before the paws follow, and straighten as she slows down
  const curl = smooth((way(since + 0.3) - way(since)) / 0.3 / cfg.bend);
  const { radius, seat, sink } = cfg.bed;
  // the cushion is a little lower towards its edge
  const cushion = (x: number, z: number): number => seat * (Math.sqrt(Math.max(0, 1 - (x * x + z * z) / radius ** 2)) - 1);
  const steps = tread(cfg.tread, cfg.hops, bones, cushion, now, total, curl, since);

  const at = Object.fromEntries(Object.entries(cfg.down).map(([part, [a, b]]) => [part, smooth((lying - a) / (b - a))])) as Record<keyof SleepConfig['down'], number>;
  const landing = blend(from, steps, smooth(since / 0.32));
  const posture: Posture = { pitch: mix(landing.pitch, cfg.curled.pitch, at.rump), turns: { ...landing.turns } };
  if (lying > 0) {
    for (const part of Object.keys(at) as (keyof typeof at)[]) {
      const lain = blend(landing, cfg.curled, at[part]).turns;
      for (const name of Object.keys(lain)) if (partOf(name) === part) posture.turns[name] = lain[name]!;
    }
  }
  const floor = rest(cfg.hops, bones, posture);
  return {
    ...from,
    ...posture,
    // a last wriggle to find the place
    yaw: from.yaw + now + cfg.wriggle * Math.sin(lying * Math.PI * 5) * Math.sin(lying * Math.PI),
    height: lying > 0 ? mix(Math.max(floor, steps.height), floor - sink, at.rump) : mix(from.height, steps.height, smooth(since / 0.32)),
    lids: mix(1, 0.6, at.head),
    asleep,
    dusk,
    press,
  };
}
