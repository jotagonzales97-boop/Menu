/**
 * Where the mascot is on her way from the header logo to the photos, and on her rounds about them, and how she is
 * posed, as plain numbers. Positions are in page pixels: the caller measures the page and gives the landing places.
 */
import { curve } from './curve';
import { gallop, type GaitConfig } from './gait';
import { blend, clamp, fromPose, mix, smooth, stand, type Bone, type Ground, type Pose, type Posture } from './rig';

export interface RoamConfig extends Ground {
  wait: number;
  ground: number;
  air: number;
  arc: number;
  yaw: { left: number; right: number };
  elevation: number;
  poses: Record<'sit' | 'gather' | 'push' | 'stretch' | 'reach' | 'land', Pose>;
}

export interface RoundConfig extends RoamConfig {
  gait: GaitConfig;
  stride: number;
  blend: number;
  lap: { takes: number; far: number };
  /** `look` and `tilt`: how far she turns to the visitor and tips her head; `blinks`: the seconds at which she shuts her eyes. */
  stop: { takes: number; look: number; tilt: number; blinks: readonly number[]; blink: number };
}

/** A place she stands on: the point under her paws and her size there. */
export interface Spot {
  x: number;
  y: number;
  scale: number;
}

/** Half the width and half the depth of her round, in pixels. */
export interface Ring {
  x: number;
  y: number;
}

export interface Roam extends Spot, Posture {
  /** Degrees. */
  yaw: number;
  elevation: number;
  /** Height of the body above the floor (model units). */
  height: number;
  /** How open her eyes are (1 = as drawn). */
  lids: number;
  /** She is on the far side of the photos. */
  behind: boolean;
  /** How much of a shadow she has under her: none while she hops over the page. */
  shadow: number;
}

/** Second at which she reaches the front of the photos and starts her rounds. */
export const arrival = (cfg: Pick<RoamConfig, 'wait' | 'ground' | 'air'>, spots: readonly Spot[]): number => cfg.wait + (spots.length - 1) * (cfg.ground + cfg.air);

/** The hops from `spots[0]`, the logo cell, to the last spot. */
export function hopAt(cfg: RoamConfig, bones: readonly Bone[], spots: readonly Spot[], t: number): Roam {
  const step = cfg.ground + cfg.air;
  const hops = spots.length - 1;
  const headingTo = (i: number): number => (i < 0 ? 0 : spots[i + 1]!.x < spots[i]!.x ? cfg.yaw.left : cfg.yaw.right);
  const i = Math.min(hops - 1, Math.max(0, Math.floor((t - cfg.wait) / step)));
  const local = Math.min(step, t - cfg.wait - i * step);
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
  const parts = Object.keys(p.sit) as (keyof Pose)[];
  const pose = t < cfg.wait ? p.sit : (Object.fromEntries(parts.map((part) => [part, curve(keys.map(([at, k]) => [at, k[part]]), local)])) as unknown as Pose);
  const posture = fromPose(pose);
  const lift = cfg.arc * Math.hypot(to.x - from.x, to.y - from.y) * 4 * u * (1 - u);
  return {
    ...posture,
    x: mix(from.x, to.x, u),
    y: mix(from.y, to.y, u) - lift,
    scale: mix(from.scale, to.scale, u),
    // she is still turning as she takes off: on the ground alone it would be a snap
    yaw: mix(headingTo(i - 1), headingTo(i), smooth(local / (g + air * 0.25))),
    elevation: cfg.elevation * smooth((t - cfg.wait) / step),
    height: stand(cfg, bones, posture),
    lids: 1,
    behind: false,
    shadow: 0,
  };
}

/** Breathing, a slow swing of the tail and a look at the visitor with her head to one side; `t` from 0 to `stop.takes`. */
function rest(cfg: RoundConfig, t: number): Posture & { lids: number } {
  const { look, tilt, takes, blinks, blink } = cfg.stop;
  const seen = smooth((t - 0.35) / 0.4) * smooth((takes - 0.3 - t) / 0.4);
  const breath = Math.sin(t * 7);
  const sit = fromPose(cfg.poses.sit);
  const lids = blinks.reduce((open, at) => Math.min(open, clamp(Math.abs(t - at) / blink)), 1);
  return {
    pitch: 0,
    lids: Math.max(0.08, lids),
    turns: {
      ...sit.turns,
      lomo: [0, 5],
      pecho: [-look * 0.25 * seen, 5 + 0.8 * breath],
      cabeza: [-look * 0.75 * seen, -8 + tilt * seen * Math.sin(t * 2.4)],
      oreja_L: [0, -7 * Math.max(0, Math.sin(t * 5.1)) ** 8],
      oreja_R: [0, 9 * Math.max(0, Math.sin(t * 3.7 + 1)) ** 8],
      cola_3: [0, 4 * Math.sin(t * 2)],
      cola_4: [0, 9 * Math.sin(t * 2 - 0.7)],
    },
  };
}

/** Second `t` of her visit: the way there, then a lap, a stop, a lap... */
export function roamAt(cfg: RoundConfig, bones: readonly Bone[], spots: readonly Spot[], ring: Ring, t: number): Roam {
  const end = arrival(cfg, spots);
  if (t < end) return hopAt(cfg, bones, spots, t);
  const front = spots[spots.length - 1]!;
  const since = t - end;
  const cycle = cfg.lap.takes + cfg.stop.takes;
  const local = since % cycle;
  const running = local < cfg.lap.takes;
  // she gets going and slows down, and keeps an even pace in between
  const u = clamp(local / cfg.lap.takes);
  const ease = 0.08;
  const run = u < ease ? (u * u) / (2 * ease) : u > 1 - ease ? 1 - ease - (1 - u) ** 2 / (2 * ease) : u - ease / 2;
  const round = running ? (run / (1 - ease)) * 360 : 0;
  const a = (round * Math.PI) / 180;

  const go = gallop(cfg.gait, bones, local / cfg.stride);
  const still = rest(cfg, running ? 0 : local - cfg.lap.takes);
  const before = since < cfg.blend ? fromPose(cfg.poses.land) : still;
  const going = running ? smooth(local / cfg.blend) * smooth((cfg.lap.takes - local) / cfg.blend) : 0;
  const posture = blend(since < cfg.lap.takes / 2 ? before : still, go, going);
  const floor = stand(cfg, bones, posture);
  const far = (1 - Math.cos(a)) / 2;
  return {
    ...posture,
    x: front.x + ring.x * Math.sin(a),
    y: front.y - ring.y * 2 * far,
    scale: front.scale * (1 - cfg.lap.far * far),
    // to the right at the front, away at the right end, to the left at the back, towards us at the left end
    yaw: cfg.yaw.right + round + (180 - cfg.yaw.right) * smooth(round / 40) * smooth((360 - round) / 40),
    elevation: cfg.elevation,
    // a paw never goes through the floor
    height: Math.max(floor, mix(floor, go.height, going)),
    lids: running ? 1 : still.lids,
    behind: Math.cos(a) < 0,
    shadow: smooth(since / cfg.blend),
  };
}
