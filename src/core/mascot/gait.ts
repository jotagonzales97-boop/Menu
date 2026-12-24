/**
 * Her gallop: the hind legs drive together, she flies stretched out, the front paws take the landing one after
 * the other and the hind ones swing in under a curled back. Each paw follows its own path; hip, knee and heel
 * are solved from it, so nothing slides out of its joint.
 */
import { curve } from './curve';
import { arm, leg, TAIL, type Bone, type Posture, type Step, type Turns } from './rig';

export interface GaitConfig {
  /** The logo sits upright: running, the whole body tips forward until the back lies almost level. */
  climb: number;
  /** Keys over one stride (0..1). */
  pitch: readonly (readonly [number, number])[];
  chest: readonly (readonly [number, number])[];
  hips: readonly (readonly [number, number])[];
  tail: readonly (readonly [number, number])[];
  /** Height of the body above the floor. */
  height: readonly (readonly [number, number])[];
  hind: readonly { at: number; step: Step }[];
  front: readonly { at: number; step: Step }[];
  /** How much later (share of a stride) the far paw of each pair and each joint of the tail come. */
  late: { hind: number; front: number; tail: number };
  ears: number;
  /** Where the toes and the fingers end at rest. */
  toe: readonly [number, number];
  finger: readonly [number, number];
}

const turn = (v: number): number => ((v % 1) + 1) % 1;

/** A smooth loop through the keys, with no seam. */
const loop = (keys: readonly (readonly [number, number])[], phase: number): number => curve([-1, 0, 1].flatMap((lap) => keys.map(([at, v]) => [at + lap, v])), turn(phase));
const stepAt = (keys: GaitConfig['hind'], phase: number): Step => [0, 1, 2].map((i) => loop(keys.map((k) => [k.at, k.step[i]!] as const), phase)) as unknown as Step;

export function gallop(cfg: GaitConfig, bones: readonly Bone[], phase: number): Posture & { height: number } {
  const pitch = cfg.climb + loop(cfg.pitch, phase);
  const hips = loop(cfg.hips, phase);
  const chest = loop(cfg.chest, phase);
  const turns: Turns = {
    cadera: [0, hips],
    lomo: [0, chest * 0.5],
    pecho: [0, chest * 0.5],
    cabeza: [0, -0.92 * (pitch + hips + chest)],
    oreja_L: [0, cfg.ears],
    oreja_R: [0, cfg.ears],
  };
  TAIL.forEach((share, i) => (turns[`cola_${i + 1}`] = [0, loop(cfg.tail, phase - i * cfg.late.tail) * share]));
  for (const [s, k] of [['L', 0], ['R', 1]] as const) {
    const [hip, knee, heel] = leg(bones, [`muslo_${s}`, `pierna_${s}`, `pie_${s}`], cfg.toe, stepAt(cfg.hind, phase - k * cfg.late.hind), pitch + hips);
    const [shoulder, wrist] = arm(bones, [`brazo_${s}`, `mano_${s}`], cfg.finger, stepAt(cfg.front, phase - k * cfg.late.front), pitch + hips + chest);
    Object.assign(turns, { [`muslo_${s}`]: [0, hip], [`pierna_${s}`]: [0, knee], [`pie_${s}`]: [0, heel], [`brazo_${s}`]: [0, shoulder], [`mano_${s}`]: [0, wrist] });
  }
  return { pitch, turns, height: loop(cfg.height, phase) };
}
