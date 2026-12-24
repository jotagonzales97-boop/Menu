/**
 * The mascot's joints as plain numbers. A posture is how far each bone is turned; it comes from the few
 * controls of a hop (`fromPose`) or from where her paws are (`limb`, which solves hip and knee).
 *
 * She faces -x. Around z, positive lowers the nose, curls the back, swings a paw down and back and lifts the
 * tail; around y, positive turns to the viewer. Everything in degrees.
 */
export interface Bone {
  name: string;
  parent: number;
  head: readonly number[];
}

/** The controls of a hop: nose tilt, upper back, hips, front paws, hind paws and tail. */
export interface Pose {
  pitch: number;
  chest: number;
  hips: number;
  front: number;
  hind: number;
  tail: number;
}

/** Bone name -> [turn around y, turn around z, roll around x (done first)]. */
export type Turns = Record<string, readonly [y: number, z: number, x?: number]>;

export interface Posture {
  /** Tilt of the whole body around `middle`. */
  pitch: number;
  turns: Turns;
}

const RAD = Math.PI / 180;
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number): number => Math.min(1, Math.max(0, v));
export const smooth = (v: number): number => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

/** Hip, knee and heel for a leg folded under her (0), thrown back (84) or swung forward (-40). */
const HIND = { back: [75, -108, 133], forward: [-14, 10, -4] } as const;
export function hindTurns(hind: number): [number, number, number] {
  const [to, k] = hind > 0 ? [HIND.back, hind / 84] : [HIND.forward, -hind / 40];
  return [to[0] * k, to[1] * k, to[2] * k];
}
/** Shoulder and wrist: reaching out the hand opens, pulled in it hangs. */
export const frontTurns = (front: number): [number, number] => [front * 0.8, front < 0 ? front * 0.55 : front * -0.3];

/** Each tail bone's share of the swing, from the root to the tip. */
export const TAIL = [0.55, 0.6, 0.65, 0.7] as const;

export function fromPose(p: Pose): Posture {
  const [hip, knee, heel] = hindTurns(p.hind);
  const [shoulder, wrist] = frontTurns(p.front);
  const turns: Turns = {
    cadera: [0, p.hips],
    lomo: [0, p.chest * 0.4],
    pecho: [0, p.chest * 0.6],
    // the head stays nearly level whatever the body does
    cabeza: [0, -0.65 * (p.pitch + p.chest + p.hips)],
  };
  TAIL.forEach((share, i) => (turns[`cola_${i + 1}`] = [0, p.tail * share]));
  for (const s of 'LR') {
    turns[`muslo_${s}`] = [0, hip];
    turns[`pierna_${s}`] = [0, knee];
    turns[`pie_${s}`] = [0, heel];
    turns[`brazo_${s}`] = [0, shoulder];
    turns[`mano_${s}`] = [0, wrist];
  }
  return { pitch: p.pitch, turns };
}

export function blend(a: Posture, b: Posture, t: number): Posture {
  const names = new Set([...Object.keys(a.turns), ...Object.keys(b.turns)]);
  const none = [0, 0, 0] as const;
  return {
    pitch: mix(a.pitch, b.pitch, t),
    turns: Object.fromEntries([...names].map((n) => [n, [0, 1, 2].map((i) => mix((a.turns[n] ?? none)[i] ?? 0, (b.turns[n] ?? none)[i] ?? 0, t)) as [number, number, number]])),
  };
}

/** Points that can touch the floor: the bone that carries each one and its resting place (x, y). */
export interface Ground {
  middle: number;
  contacts: readonly { bone: string; x: number; y: number }[];
}

const spin = (x: number, y: number, cx: number, cy: number, degrees: number): [number, number] => {
  const c = Math.cos(degrees * RAD);
  const s = Math.sin(degrees * RAD);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};

/** Where a resting point ends up: carried by its bone, that bone's parents and the tilt of the body. */
export function placed(middle: number, bones: readonly Bone[], posture: Posture, name: string, x: number, y: number): [number, number] {
  let point: [number, number] = [x, y];
  for (let bone = bones.find((b) => b.name === name); bone; bone = bones[bone.parent]) {
    point = spin(point[0], point[1], bone.head[0]!, bone.head[1]!, posture.turns[bone.name]?.[1] ?? 0);
  }
  return spin(point[0], point[1], 0, middle, posture.pitch);
}

/** How far she has to be raised for her lowest point to touch the floor. */
export const stand = (cfg: Ground, bones: readonly Bone[], posture: Posture): number => -Math.min(...cfg.contacts.map((c) => placed(cfg.middle, bones, posture, c.bone, c.x, c.y)[1]));

/** Where a paw is: from the hip (or shoulder) to the heel (or wrist), and which way the foot points (180 = ahead, 270 = down). */
export type Step = readonly [x: number, y: number, foot: number];

const angle = (x: number, y: number): number => Math.atan2(y, x) / RAD;
/** The same turn, the short way round. */
const near = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

/**
 * Turns of a limb of three bones so that its heel and foot are at `step`, whatever its `parents` (degrees) are
 * doing. `tip` is where the foot ends at rest. The knee bends forward.
 */
export function leg(bones: readonly Bone[], names: readonly [string, string, string], tip: readonly [number, number], [x, y, foot]: Step, parents: number): [number, number, number] {
  const [hip, knee, heel] = names.map((n) => bones.find((b) => b.name === n)!.head) as [readonly number[], readonly number[], readonly number[]];
  const upper = [knee[0]! - hip[0]!, knee[1]! - hip[1]!] as const;
  const lower = [heel[0]! - knee[0]!, heel[1]! - knee[1]!] as const;
  const a = Math.hypot(...upper);
  const b = Math.hypot(...lower);
  const d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, Math.hypot(x, y)));
  const open = Math.acos((a * a + d * d - b * b) / (2 * a * d)) / RAD;
  const thigh = angle(x, y) - open;
  const [kx, ky] = [a * Math.cos(thigh * RAD), a * Math.sin(thigh * RAD)];
  const k = d / (Math.hypot(x, y) || 1);
  const shin = angle(x * k - kx, y * k - ky);
  const one = near(thigh - angle(...upper) - parents);
  const two = near(shin - angle(...lower) - parents - one);
  return [one, two, near(foot - angle(tip[0] - heel[0]!, tip[1] - heel[1]!) - parents - one - two)];
}

/** The same for a front leg, which has no knee to bend: it points at the step and the hand does the rest. */
export function arm(bones: readonly Bone[], names: readonly [string, string], tip: readonly [number, number], [x, y, hand]: Step, parents: number): [number, number] {
  const [shoulder, wrist] = names.map((n) => bones.find((b) => b.name === n)!.head) as [readonly number[], readonly number[]];
  const one = near(angle(x, y) - angle(wrist[0]! - shoulder[0]!, wrist[1]! - shoulder[1]!) - parents);
  return [one, near(hand - angle(tip[0] - wrist[0]!, tip[1] - wrist[1]!) - parents - one)];
}
