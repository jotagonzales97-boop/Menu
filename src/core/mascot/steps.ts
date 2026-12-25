/**
 * The mascot stepping round on the spot. Every paw stays where it was put while the body turns over it, then it is
 * lifted and put down further on: hips, knees, shoulders and wrists are solved in space from where the paws are.
 */
import { clamp, mix, smooth, type Bone, type Ground, type Posture, type Turns } from './rig';

const RAD = Math.PI / 180;
type Vec = readonly [number, number, number];
/** Rows of a turn in space. */
type Mat = readonly [Vec, Vec, Vec];

const rx = (d: number): Mat => [[1, 0, 0], [0, Math.cos(d * RAD), -Math.sin(d * RAD)], [0, Math.sin(d * RAD), Math.cos(d * RAD)]];
const ry = (d: number): Mat => [[Math.cos(d * RAD), 0, Math.sin(d * RAD)], [0, 1, 0], [-Math.sin(d * RAD), 0, Math.cos(d * RAD)]];
const rz = (d: number): Mat => [[Math.cos(d * RAD), -Math.sin(d * RAD), 0], [Math.sin(d * RAD), Math.cos(d * RAD), 0], [0, 0, 1]];
const flip = (m: Mat): Mat => [0, 1, 2].map((i) => m.map((row) => row[i]!)) as unknown as Mat;
const turned = (m: Mat, v: readonly number[]): Vec => m.map((row) => row[0] * v[0]! + row[1] * v[1]! + row[2] * v[2]!) as unknown as Vec;
const times = (a: Mat, b: Mat): Mat => flip(flip(b).map((column) => turned(a, column)) as unknown as Mat);
const minus = (a: readonly number[], b: readonly number[]): Vec => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const plus = (a: readonly number[], b: readonly number[]): Vec => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!];
const angle = (x: number, y: number): number => Math.atan2(y, x) / RAD;

/** A turn as a bone takes it (rig.ts `Turns`: around x first, then z, then y). */
const asTurns = (m: Mat): [number, number, number] => [angle(m[0][0], -m[2][0]), Math.asin(Math.min(1, Math.max(-1, m[1][0]))) / RAD, angle(m[1][1], -m[1][2])];
const ofTurns = ([y, z, x = 0]: readonly [number, number, number?]): Mat => times(ry(y), times(rz(z), rx(x)));

interface Frame {
  turn: Mat;
  at: Vec;
}

/** Where each bone is and how it is turned, seen from her body (before it is raised or turned to a side); worked out once each. */
function framer(middle: number, bones: readonly Bone[], { pitch, turns }: Posture): (bone: Bone) => Frame {
  const known = new Map<Bone, Frame>();
  const lean = rz(pitch);
  return function frame(bone): Frame {
    const done = known.get(bone);
    if (done) return done;
    const parent = bones[bone.parent];
    const up: Frame = parent ? frame(parent) : { turn: lean, at: turned(lean, [0, -middle, 0]) };
    const start = parent ? parent.head : [0, 0, 0];
    const at = plus(up.at, turned(up.turn, minus(bone.head, start)));
    const made: Frame = { turn: times(up.turn, ofTurns(turns[bone.name] ?? [0, 0])), at: parent ? at : plus(at, [0, middle, 0]) };
    known.set(bone, made);
    return made;
  };
}

const named = (bones: readonly Bone[], name: string): Bone => bones.find((b) => b.name === name)!;

/** How far she has to be raised for her lowest point to touch the floor, bent sideways or not. */
export function rest(cfg: Ground, bones: readonly Bone[], posture: Posture): number {
  const frame = framer(cfg.middle, bones, posture);
  return -Math.min(
    ...cfg.contacts.map(({ bone, x, y }) => {
      const b = named(bones, bone);
      const f = frame(b);
      return plus(f.at, turned(f.turn, minus([x, y, b.head[2]!], b.head)))[1];
    }),
  );
}

/**
 * A limb of two lengths that ends at `goal`: turns of its first bone and bend of the second one (knee or wrist,
 * always forward), and how the second one ends up turned.
 */
function reach(from: Frame, joints: readonly [Vec, Vec, Vec], goal: Vec): { first: [number, number, number]; bend: number; turn: Mat } {
  const upper = minus(joints[1], joints[0]);
  const lower = minus(joints[2], joints[1]);
  const way = minus(goal, from.at);
  // what the limb stands out sideways by itself
  const side = upper[2] + lower[2];
  const down = -Math.sqrt(Math.max(1e-6, way[1] ** 2 + way[2] ** 2 - side ** 2));
  const lean = angle(way[1], way[2]) - angle(down, side);
  const a = Math.hypot(upper[0], upper[1]);
  const b = Math.hypot(lower[0], lower[1]);
  const long = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, Math.hypot(way[0], down)));
  const towards = angle(way[0], down);
  const open = Math.acos((a * a + long * long - b * b) / (2 * a * long)) / RAD;
  const one = towards - open - angle(upper[0], upper[1]);
  const [ex, ey] = [long * Math.cos(towards * RAD) - a * Math.cos((towards - open) * RAD), long * Math.sin(towards * RAD) - a * Math.sin((towards - open) * RAD)];
  const bend = ((((angle(ex, ey) - angle(lower[0], lower[1]) - one + 180) % 360) + 360) % 360) - 180;
  const turn = times(rx(lean), rz(one));
  return { first: asTurns(times(flip(from.turn), turn)), bend, turn: times(turn, rz(bend)) };
}

export interface TreadConfig {
  /** How she carries herself on all fours. */
  pitch: number;
  chest: number;
  hips: number;
  height: number;
  /** Nose towards the cushion, and how much it bobs as she sniffs. */
  nose: number;
  sniff: number;
  /** How far each part bends into the turn. */
  curl: { lomo: number; pecho: number; cabeza: number; tail: number };
  tail: readonly number[];
  /** Degrees she turns between two steps of the same paw, and the share of them the paw is on the ground. */
  stride: number;
  planted: number;
  /** When each paw steps (share of a stride), and how high it is lifted. */
  order: { hindL: number; frontL: number; hindR: number; frontR: number };
  lift: { hind: number; front: number };
  /** Where heels and fingertips stand, seen from her middle: ahead is negative; the third is how far to the side. */
  heel: Vec;
  finger: Vec;
  /** Up and down, and from side to side, with the steps. */
  bob: number;
  sway: number;
}

/** Where a paw is, as degrees she had turned when it was put there, after `now` of `total` degrees; `air`: 0 to 1 and back while lifted. */
export function pawAt(cfg: Pick<TreadConfig, 'stride' | 'planted'>, offset: number, now: number, total: number): { at: number; air: number } {
  // it stands where the body will be over it halfway through; the first and the last time, straight under her
  const spot = (k: number): number => {
    const start = cfg.stride * (k + offset);
    return start <= 0 ? 0 : start + cfg.stride * cfg.planted >= total ? total : start + (cfg.stride * cfg.planted) / 2;
  };
  const swinging = cfg.stride * (1 - cfg.planted);
  // the step that would be half done when she starts, or when she stops, is moved so that it is done whole
  const lifted = (k: number): number => Math.min(total - swinging, Math.max(0, cfg.stride * (k + offset + cfg.planted)));
  const beat = Math.floor(now / cfg.stride - offset);
  const k = beat + offset > 0 && now < lifted(beat - 1) + swinging ? beat - 1 : beat;
  const swing = clamp((now - lifted(k)) / swinging);
  const [from, to] = [spot(k), spot(k + 1)];
  return { at: mix(from, to, smooth(swing)), air: from === to ? 0 : Math.sin(swing * Math.PI) };
}

/** On all fours after turning `now` of `total` degrees; `curl`: how bent into the turn she is (0 to 1); `t`: seconds, for her nose. */
export function tread(cfg: TreadConfig, ground: Ground, bones: readonly Bone[], floor: (x: number, z: number) => number, now: number, total: number, curl: number, t: number): Posture & { height: number } {
  const beat = (now / cfg.stride) * Math.PI * 2;
  const { pitch } = cfg;
  /** A bend to the side around the upright, for a part of her that is tilted by `tilt`. */
  const aside = (bend: number, z: number, tilt: number): [number, number, number] => [bend * curl * Math.cos(tilt * RAD), z, bend * curl * Math.sin(tilt * RAD)];
  const back = pitch + cfg.hips;
  const neck = back + cfg.chest;
  const sway = cfg.sway * Math.sin(beat);
  const turns: Turns = {
    cadera: aside(sway, cfg.hips, pitch),
    lomo: aside(cfg.curl.lomo - sway, cfg.chest * 0.4, back),
    pecho: aside(cfg.curl.pecho - sway * 0.5, cfg.chest * 0.6, back + cfg.chest * 0.4),
    cabeza: aside(cfg.curl.cabeza, -neck + cfg.nose + cfg.sniff * Math.sin(t * 17) * (0.5 + 0.5 * Math.sin(t * 2.6)), neck),
    ...Object.fromEntries(cfg.tail.map((z, i) => [`cola_${i + 1}`, aside(-cfg.curl.tail, z, i ? 0 : back)])),
  };
  const posture: Posture = { pitch, turns };
  const height = cfg.height + cfg.bob * Math.sin(beat * 2);
  // the limbs are not in `turns` yet: hips and shoulders are seen as they hang from the body
  const frame = framer(ground.middle, bones, posture);
  for (const [s, side] of [['L', 1], ['R', -1]] as const) {
    const place = ([x, y, z]: Vec, offset: number, lift: number): { goal: Vec; heading: number; air: number } => {
      const { at, air } = pawAt(cfg, offset, now, total);
      const [px, , pz] = turned(ry(at - now), [x, 0, z * side]);
      return { goal: [px, y + floor(px, pz) + lift * air - height, pz], heading: at - now, air };
    };
    const joints = (names: readonly string[]): Vec[] => names.map((n) => named(bones, n).head as unknown as Vec);

    const hind = place(cfg.heel, cfg.order[`hind${s}`], cfg.lift.hind);
    const [hip, knee, heel] = joints([`muslo_${s}`, `pierna_${s}`, `pie_${s}`]) as [Vec, Vec, Vec];
    const leg = reach(frame(named(bones, `muslo_${s}`)), [hip, knee, heel], hind.goal);
    turns[`muslo_${s}`] = leg.first;
    turns[`pierna_${s}`] = [0, leg.bend];
    // the sole stays flat and pointing where it was put; in the air the toes hang
    turns[`pie_${s}`] = asTurns(times(flip(leg.turn), times(ry(hind.heading), rz(16 * hind.air))));

    const front = place(cfg.finger, cfg.order[`front${s}`], cfg.lift.front);
    const [shoulder, wrist] = joints([`brazo_${s}`, `mano_${s}`]) as [Vec, Vec];
    const tip = ground.contacts.find((c) => c.bone === 'mano_L')!;
    const arm = reach(frame(named(bones, `brazo_${s}`)), [shoulder, wrist, [tip.x, tip.y, wrist[2]]], front.goal);
    turns[`brazo_${s}`] = arm.first;
    turns[`mano_${s}`] = [0, arm.bend];
  }
  return { ...posture, height };
}

/** Where a point of a bone is in the room, once she is raised and turned (for the tests: a paw on the ground does not slide). */
export function inRoom(ground: Ground, bones: readonly Bone[], state: Posture & { height: number; yaw: number }, name: string, point: readonly number[]): Vec {
  const b = named(bones, name);
  const f = framer(ground.middle, bones, state)(b);
  return turned(ry(state.yaw), plus(plus(f.at, turned(f.turn, minus(point, b.head))), [0, state.height, 0]));
}
