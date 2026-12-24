/**
 * The motion of the intro as plain numbers: where the mascot and the camera are at any second.
 *
 * Gait of a chinchilla (a bound): it gathers, the front leaves the ground first, the hind legs drive, the body
 * stretches with the tail trailing, the front paws take the landing nose-down and the hind legs swing in under
 * an arched back. Flights are ballistic (height follows from how long they last); on the ground the body rests
 * on whichever paw is lowest, so it neither floats nor sinks; the head stays level and the tail follows late.
 *
 * She only ever hops, always the way she faces: it is the camera that comes to meet her at the end.
 *
 * The mascot faces -x at yaw 0. Settings are in degrees, the frame is in radians. Around z, positive lowers the
 * nose, curls the back, swings a paw down and back, and lifts the tail; around y, positive turns to the viewer.
 */
import { curve } from '../mascot/curve';
import { clamp, fromPose, mix, placed, smooth, stand, TAIL, type Bone, type Pose } from '../mascot/rig';

export type Vec3 = [number, number, number];

/** What the motion needs from the settings (config/intro.ts). */
export interface IntroConfig {
  camera: {
    fov: number;
    portraitZoom: number;
    keys: readonly { t: number; theta: number; phi: number; at: readonly number[]; fit: readonly number[] }[];
  };
  gravity: number;
  /** Height the body tilts around. */
  middle: number;
  /** Points that can touch the floor: the bone that carries each one and its resting place (x, y). */
  contacts: readonly { bone: string; x: number; y: number }[];
  poses: Record<'sit' | 'gather' | 'push' | 'stretch' | 'reach' | 'land' | 'gathered', Pose>;
  /** Where the head is turned over time: [second, degrees]. */
  look: readonly (readonly number[])[];
  /** Spans in which it sniffs the air. */
  sniffs: readonly (readonly number[])[];
  hops: readonly { from: number; to: number; at: readonly number[]; yaw: number }[];
  /** Share of the flying speed the body keeps while the paws are on the ground, and how far it rolls on when it stops. */
  momentum: { stance: number; settle: number };
  /** The camera closes in from `from` until it is `near` units from her eye at `to`, seen from `theta` / `phi`. */
  finale: { from: number; to: number; theta: number; near: number; phi: number; flash: number; fade: number; end: number };
}

export interface Frame {
  position: Vec3;
  yaw: number;
  pitch: number;
  /** Height of the lowest paw above the floor. */
  height: number;
  /** Bone name -> [turn around y, turn around z]. */
  bones: Record<string, [number, number]>;
  camera: { position: Vec3; target: Vec3 };
  /** 0..1: how far the white has spread from the eye, and how much of the overlay is left. */
  flash: number;
  opacity: number;
}

const RAD = Math.PI / 180;

/** The postures over the whole intro, in time order. */
function timeline({ poses, hops }: IntroConfig): [number, Pose][] {
  const keys: [number, Pose][] = [[0, poses.sit]];
  const add = (t: number, pose: Pose): void => {
    if (t > keys[keys.length - 1]![0] + 0.01) keys.push([t, pose]);
  };
  hops.forEach((hop, i) => {
    const air = hop.to - hop.from;
    add(hop.from - 0.34, poses.sit);
    add(hop.from - 0.11, poses.gather);
    add(hop.from, poses.push);
    add(hop.from + air * 0.3, poses.stretch);
    add(hop.from + air * 0.74, poses.reach);
    add(hop.to, poses.land);
    const next = hops[i + 1];
    if (next && next.from - hop.to < 0.25) add((hop.to + next.from) / 2, poses.gathered);
    else {
      add(hop.to + 0.1, poses.gathered);
      add(hop.to + 0.32, poses.sit);
    }
  });
  return keys;
}

function poseAt(keys: [number, Pose][], t: number): Pose {
  const part = (name: keyof Pose): number =>
    curve(
      keys.map(([at, pose]) => [at, pose[name]]),
      t,
    );
  return { pitch: part('pitch'), chest: part('chest'), hips: part('hips'), front: part('front'), hind: part('hind'), tail: part('tail') };
}

/**
 * Where the feet are over the floor. In the air it travels at a steady speed; on the ground it keeps part of
 * it (a quick bound) or rolls to a stop (a pause), so it never halts dead between hops.
 */
function track({ hops, momentum }: IntroConfig, t: number): [number, number] {
  let spot: [number, number] = [0, 0];
  for (let i = 0; i < hops.length; i++) {
    const hop = hops[i]!;
    const before = hops[i - 1];
    let start = spot;
    if (before) {
      const gap = hop.from - before.to;
      const from = hops[i - 2]?.at ?? [0, 0];
      const length = Math.hypot(before.at[0]! - from[0]!, before.at[1]! - from[1]!) || 1;
      const quick = gap < 0.25;
      const roll = quick ? (length / (before.to - before.from)) * gap * momentum.stance : momentum.settle;
      start = [spot[0] + ((hop.at[0]! - spot[0]) / Math.hypot(hop.at[0]! - spot[0], hop.at[1]! - spot[1])) * roll, spot[1] + ((hop.at[1]! - spot[1]) / Math.hypot(hop.at[0]! - spot[0], hop.at[1]! - spot[1])) * roll];
      if (t <= hop.from) {
        const k = quick ? clamp((t - before.to) / gap) : 1 - (1 - clamp((t - before.to) / 0.3)) ** 2;
        return [mix(spot[0], start[0], k), mix(spot[1], start[1], k)];
      }
    } else if (t <= hop.from) return spot;
    if (t < hop.to) {
      const u = (t - hop.from) / (hop.to - hop.from);
      return [mix(start[0], hop.at[0]!, u), mix(start[1], hop.at[1]!, u)];
    }
    spot = [hop.at[0]!, hop.at[1]!];
  }
  return spot;
}

/** Turns a model-space point by the mascot's heading. */
export const turnY = ([x, y, z]: Vec3, yaw: number): Vec3 => [x * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - x * Math.sin(yaw)];

/**
 * The operator: follows the keys, then dollies to the place where they will meet, so she is seen crossing the
 * screen towards it (a camera that tracked her would leave her hopping on the spot). The distance shrinks by a
 * steady ratio, and only at the very end does it hold her eye.
 */
function camera(cfg: IntroConfig, t: number, aspect: number, spot: [number, number], meet: Vec3, eye: Vec3): Frame['camera'] {
  const { keys, fov, portraitZoom } = cfg.camera;
  const { finale } = cfg;
  const along = (value: (k: (typeof keys)[number]) => number): number =>
    curve(
      keys.map((k) => [k.t, value(k)]),
      t,
    );
  const run = clamp((t - finale.from) / (finale.to - finale.from));
  const follow = smooth(run * 1.5);
  const close = smooth((run - 0.7) / 0.3);
  const theta = mix(along((k) => k.theta), finale.theta, smooth(run)) * RAD;
  const phi = mix(along((k) => k.phi), finale.phi, smooth(run)) * RAD;
  // between where she is (her track, not her bounce) and the meeting place: she stays in sight and gains on it
  const aim = [spot[0], 1.1, spot[1]].map((v, i) => mix(v, meet[i]!, 0.45));
  const target = [0, 1, 2].map((i) => mix(mix(along((k) => k.at[i]!), aim[i]!, follow), eye[i]!, close)) as Vec3;
  // the container stays whole while it matters; for the approach a narrow screen comes closer
  const zoom = aspect < 1 ? mix(1, portraitZoom, smooth(t - keys[3]!.t)) : 1;
  const far = Math.max((along((k) => k.fit[0]!) * zoom) / aspect, along((k) => k.fit[1]!)) / 2 / Math.tan((fov / 2) * RAD);
  const distance = far * (finale.near / far) ** (run ** 2);
  return {
    target,
    position: [target[0] + Math.sin(theta) * Math.cos(phi) * distance, target[1] + Math.sin(phi) * distance, target[2] + Math.cos(theta) * Math.cos(phi) * distance],
  };
}

/** Where the body and its eye are (the eye of the side the camera sees). */
function body(cfg: IntroConfig, keys: [number, Pose][], t: number, bones: readonly Bone[]) {
  const { hops, gravity } = cfg;
  const pose = poseAt(keys, t);
  const yaw =
    curve(
      [
        [hops[0]!.from - 0.06, 0],
        [hops[0]!.to - 0.05, hops[0]!.yaw],
      ],
      t,
    ) * RAD;

  // feet on the ground, or on a ballistic arc between two places where they touch it
  const spot = track(cfg, t);
  const lift = (p: Pose): number => stand(cfg, bones, fromPose(p));
  let rise = lift(pose);
  let height = 0;
  let air = false;
  const flying = hops.find((hop) => t > hop.from && t < hop.to);
  if (flying) {
    const u = (t - flying.from) / (flying.to - flying.from);
    height = 4 * ((gravity * (flying.to - flying.from) ** 2) / 8) * u * (1 - u);
    rise = mix(lift(poseAt(keys, flying.from)), lift(poseAt(keys, flying.to)), u) + height;
    air = true;
  }
  const position: Vec3 = [spot[0], rise, spot[1]];

  const eyeBone = bones.find((b) => b.name === 'ojo_L')!;
  const [ex, ey] = placed(cfg.middle, bones, fromPose(pose), 'ojo_L', eyeBone.head[0]!, eyeBone.head[1]!);
  const eye = turnY([ex, ey, eyeBone.head[2]!], yaw).map((v, i) => v + position[i]!) as Vec3;
  return { pose, yaw, position, height, air, eye };
}

export function frameAt(cfg: IntroConfig, t: number, aspect: number, bones: readonly Bone[]): Frame {
  const { finale } = cfg;
  const keys = timeline(cfg);
  const { pose, yaw, position, height, air, eye } = body(cfg, keys, t, bones);
  const view = camera(cfg, t, aspect, track(cfg, t), body(cfg, keys, finale.to, bones).eye, eye);

  // a small shake as she bumps into it
  const after = t - finale.to + 0.05;
  const jolt = after > 0 ? Math.exp(-after * 14) * Math.sin(after * 90) * 0.006 : 0;
  const shaken: Frame['camera'] = { target: [view.target[0] + jolt, view.target[1] - jolt * 0.6, view.target[2]], position: view.position };

  const look = curve(cfg.look, t);
  const sniff = cfg.sniffs.reduce((sum, [a, b]) => (t > a! && t < b! ? sum + Math.sin(((t - a!) / (b! - a!)) * Math.PI) * Math.sin((t - a!) * Math.PI * 14) : sum), 0);
  const breathe = air ? 0 : Math.sin(t * Math.PI * 3);
  // the tail swings behind the body, each joint a little later
  const tail = (lag: number): number => poseAt(keys, t - lag).tail;
  const turns: Record<string, [number, number]> = {};
  for (const [name, [y, z]] of Object.entries(fromPose(pose).turns)) turns[name] = [y, z];
  // the right paws a hair behind the left ones, never in perfect step
  for (const [name, [y, z]] of Object.entries(fromPose(poseAt(keys, t - 0.018)).turns)) if (name.endsWith('_R')) turns[name] = [y, z];
  turns['pecho']![0] = look * 0.22;
  turns['pecho']![1] += 0.6 * breathe;
  turns['cabeza']![0] = look * 0.78;
  turns['cabeza']![1] += 2.6 * sniff;
  TAIL.forEach((share, i) => (turns[`cola_${i + 1}`] = [0, tail(0.02 + i * 0.045) * share + (i ? 0 : 1.5 * breathe)]));

  return {
    position,
    yaw,
    pitch: pose.pitch * RAD,
    height,
    bones: Object.fromEntries(Object.entries(turns).map(([name, [y, z]]) => [name, [y * RAD, z * RAD]])),
    camera: shaken,
    flash: clamp((t - finale.flash) / (finale.to - finale.flash)),
    opacity: 1 - smooth((t - finale.fade) / (finale.end - finale.fade)),
  };
}
