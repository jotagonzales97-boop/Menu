/**
 * Where the mascot is on its way from the header logo to its running spot, and how it is posed, as plain
 * numbers. Positions are in page pixels: the caller measures the page and gives the landing places.
 */
import { curve, type Pose } from '../intro/choreography';

export interface RoamConfig {
  wait: number;
  ground: number;
  air: number;
  arc: number;
  yaw: { left: number; right: number };
  elevation: number;
  run: { period: number; blend: number; climb: number; bob: number; stretch: number; limbs: number; ears: number; poses: readonly Pose[] };
  poses: Record<'sit' | 'gather' | 'push' | 'stretch' | 'reach' | 'land', Pose>;
}

/** A place she stands on: the point under her paws and her size there. */
export interface Spot {
  x: number;
  y: number;
  scale: number;
}

export interface Roam {
  x: number;
  y: number;
  scale: number;
  /** Degrees. */
  yaw: number;
  elevation: number;
  pose: Pose;
  /** Length of the body (1 = at rest), bob above the ground (model units) and ears laid back (degrees). */
  stretch: number;
  bob: number;
  ears: number;
  /** Size of arms and legs. */
  limbs: number;
}

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const PARTS = ['pitch', 'chest', 'hips', 'front', 'hind', 'tail'] as const;
const blend = (a: Pose, b: Pose, t: number): Pose => Object.fromEntries(PARTS.map((p) => [p, mix(a[p], b[p], t)])) as unknown as Pose;

/** Second at which she reaches her spot and starts to run. */
export const arrival = (cfg: RoamConfig, spots: readonly Spot[]): number => cfg.wait + (spots.length - 1) * (cfg.ground + cfg.air);

/** The gallop, round and round: a smooth loop through the four postures. */
function gallop(cfg: RoamConfig, seconds: number): { pose: Pose; phase: number } {
  const { poses, period } = cfg.run;
  const phase = (((seconds / period) % 1) + 1) % 1;
  const pose = Object.fromEntries(
    PARTS.map((part) => {
      // two turns of keys so the curve keeps its speed across the seam
      const keys = [-1, 0, 1].flatMap((lap) => poses.map((p, i) => [lap + i / poses.length, p[part]]));
      return [part, curve(keys, phase)];
    }),
  ) as unknown as Pose;
  return { pose, phase };
}

/** `spots[0]` is the logo cell, the last one is where she runs. */
export function roamAt(cfg: RoamConfig, spots: readonly Spot[], t: number): Roam {
  const step = cfg.ground + cfg.air;
  const hops = spots.length - 1;
  const end = arrival(cfg, spots);
  const headingTo = (i: number): number => (i < 0 ? 0 : spots[i + 1]!.x < spots[i]!.x ? cfg.yaw.left : cfg.yaw.right);
  const out = smooth((t - cfg.wait) / step);
  const still = { stretch: 1, bob: 0, ears: 0, limbs: 1, elevation: cfg.elevation * out };

  if (t < end) {
    const i = Math.min(hops - 1, Math.max(0, Math.floor((t - cfg.wait) / step)));
    const local = t - cfg.wait - i * step;
    const from = spots[i]!;
    const to = spots[i + 1]!;
    const u = clamp((local - cfg.ground) / cfg.air);
    const { poses: p, ground: g, air } = cfg;
    const keys: [number, Pose][] = [
      [0, i === 0 ? p.sit : p.land],
      [g * 0.55, p.gather],
      [g, p.push],
      [g + air * 0.3, p.stretch],
      [g + air * 0.75, p.reach],
      [g + air, p.land],
    ];
    const pose =
      t < cfg.wait
        ? p.sit
        : (Object.fromEntries(
            PARTS.map((part) => [
              part,
              curve(
                keys.map(([at, k]) => [at, k[part]]),
                local,
              ),
            ]),
          ) as unknown as Pose);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const height = cfg.arc * length * 4 * u * (1 - u);
    return {
      ...still,
      x: mix(from.x, to.x, u),
      y: mix(from.y, to.y, u) - height,
      scale: mix(from.scale, to.scale, u),
      yaw: mix(headingTo(i - 1), headingTo(i), smooth(local / g)),
      pose,
    };
  }

  const last = spots[hops]!;
  const into = smooth((t - end) / cfg.run.blend);
  const { pose, phase } = gallop(cfg, t - end);
  const running = { ...pose, pitch: pose.pitch + cfg.run.climb };
  // long in the air (half way round), short when the legs are gathered under her
  const long = Math.cos((phase - 0.5) * Math.PI * 2);
  return {
    x: last.x,
    y: last.y,
    scale: last.scale,
    yaw: headingTo(hops - 1),
    elevation: cfg.elevation,
    pose: blend(cfg.poses.land, running, into),
    stretch: 1 + cfg.run.stretch * long * into,
    bob: cfg.run.bob * Math.max(0, long) * into,
    ears: cfg.run.ears * into,
    limbs: 1 + cfg.run.limbs * (0.6 + 0.4 * long) * into,
  };
}
