/**
 * The motion of the intro as plain numbers: where the mascot and the camera are at any second.
 * Gait of a chinchilla: it bounds. The strong hind legs push, the body stretches nose-up with the tail
 * streaming behind, the front paws take the landing and the hind legs swing in under a low crouch.
 *
 * The mascot faces -x at yaw 0. Angles are radians; bone angles turn around the model's own axes
 * (z: positive lowers the head, y: turns the head towards the viewer).
 */
export type Vec3 = [number, number, number];

/** What the motion needs from the settings (config/intro.ts). */
export interface IntroConfig {
  camera: {
    fov: number;
    portraitZoom: number;
    keys: readonly { t: number; theta: number; phi: number; at: readonly number[]; fit: readonly number[] }[];
  };
  look: { start: number; end: number; yaw: number };
  hops: readonly { from: number; to: number; at: readonly number[]; height: number; yaw: number }[];
  leap: { from: number; to: number; height: number; flash: number; fade: number; end: number };
}

export interface Frame {
  /** Feet of the mascot, its heading, nose-up/down tilt and squash (1 = none). */
  position: Vec3;
  yaw: number;
  pitch: number;
  stretch: Vec3;
  /** Bone name -> [turn around y, turn around z]. */
  bones: Record<string, [number, number]>;
  camera: { position: Vec3; target: Vec3 };
  /** 0..1: white over everything, and how much of the overlay is left. */
  flash: number;
  opacity: number;
}

const RAD = Math.PI / 180;
const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix3 = (a: readonly number[], b: readonly number[], t: number): Vec3 => [mix(a[0]!, b[0]!, t), mix(a[1]!, b[1]!, t), mix(a[2]!, b[2]!, t)];
/** A bump from 0 to 1 and back over [start, start + length]. */
const pulse = (t: number, start: number, length: number): number => {
  const u = (t - start) / length;
  return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
};

/** Turns a model-space point by the mascot's heading. */
export const turnY = ([x, y, z]: Vec3, yaw: number): Vec3 => [x * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - x * Math.sin(yaw)];

function camera(cfg: IntroConfig, t: number, aspect: number): Frame['camera'] {
  const { keys, fov, portraitZoom } = cfg.camera;
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1]!.t) i++;
  const a = keys[i]!;
  const b = keys[i + 1]!;
  const k = smooth((t - a.t) / (b.t - a.t));
  const theta = mix(a.theta, b.theta, k) * RAD;
  const phi = mix(a.phi, b.phi, k) * RAD;
  const target = mix3(a.at, b.at, k);
  // the container stays whole while it matters; for the approach a narrow screen comes closer
  const zoom = aspect < 1 ? mix(1, portraitZoom, smooth((t - keys[3]!.t) / 1)) : 1;
  const distance = (Math.max((mix(a.fit[0]!, b.fit[0]!, k) * zoom) / aspect, mix(a.fit[1]!, b.fit[1]!, k)) / 2) / Math.tan((fov / 2) * RAD);
  return {
    target,
    position: [target[0] + Math.sin(theta) * Math.cos(phi) * distance, target[1] + Math.sin(phi) * distance, target[2] + Math.cos(theta) * Math.cos(phi) * distance],
  };
}

/**
 * The frame at second `t`. `eye` is the model-space place of the eye that faces the camera in the last
 * leap: it is what ends up against the lens.
 */
export function frameAt(cfg: IntroConfig, t: number, aspect: number, eye: Vec3): Frame {
  const { hops, leap, look } = cfg;
  const view = camera(cfg, Math.min(t, leap.from), aspect);

  let position: Vec3 = [0, 0, 0];
  let yaw = 0;
  let air = -1; // 0..1 while off the ground
  let crouch = 0;
  for (const hop of hops) {
    const u = (t - hop.from) / (hop.to - hop.from);
    crouch += pulse(t, hop.from - 0.22, 0.26) + 0.7 * pulse(t, hop.to - 0.05, 0.26);
    if (u <= 0) break;
    const end: Vec3 = [hop.at[0]!, 0, hop.at[1]!];
    if (u < 1) {
      air = u;
      position = mix3(position, end, u);
      position[1] = 4 * hop.height * u * (1 - u);
      yaw = mix(yaw, hop.yaw * RAD, smooth(u * 1.15));
      break;
    }
    position = end;
    yaw = hop.yaw * RAD;
  }

  crouch += pulse(t, leap.from - 0.3, 0.36);
  const out = clamp((t - leap.from) / (leap.to - leap.from));
  if (out > 0) {
    air = out * 0.8;
    // the lens: just ahead of the camera, so the eye is what hits it
    const away = [view.target[0] - view.position[0], view.target[1] - view.position[1], view.target[2] - view.position[2]];
    const length = Math.hypot(...away) || 1;
    const offset = turnY(eye, yaw);
    const hit: Vec3 = [0, 1, 2].map((i) => view.position[i]! + (away[i]! / length) * 0.12 - offset[i]!) as Vec3;
    const k = out ** 1.8;
    position = mix3(position, hit, k);
    position[1] += 4 * leap.height * k * (1 - k);
  }

  const flying = air < 0 ? 0 : Math.sin(Math.PI * air);
  const sway = air < 0 ? 0 : Math.sin(2 * Math.PI * air);
  const breathe = Math.sin(t * 2 * Math.PI * 1.4) * (air < 0 ? 1 : 0);
  const glance = smooth((t - look.start) / 0.45) * (1 - smooth((t - look.end - 0.5) / 0.45));
  const lag = air < 0 ? 0 : Math.sin(Math.PI * clamp(air - 0.18)); // the tail trails the body
  const hind = air < 0 ? -6 * crouch : mix(42, -20, smooth(air)) * flying;
  const front = air < 0 ? 8 * crouch : -30 * flying;

  const bones: Frame['bones'] = {
    pecho: [glance * look.yaw * 0.22 * RAD, (4 * crouch - 3 * sway) * RAD],
    cabeza: [glance * look.yaw * RAD, (9 * crouch - 8 * flying + 1.2 * breathe) * RAD],
    cadera: [0, (-5 * crouch + 7 * sway) * RAD],
    cola_1: [0, (14 * lag - 8 * crouch + 2 * breathe) * RAD],
    cola_2: [0, (10 * lag - 4 * crouch + 3 * Math.sin(t * 5) * (air < 0 ? 1 : 0)) * RAD],
    cola_3: [0, (20 * lag - 10 * crouch) * RAD],
  };
  for (const side of ['L', 'R']) {
    bones[`pata_${side}`] = [0, hind * RAD];
    bones[`brazo_${side}`] = [0, front * RAD];
  }

  return {
    position,
    yaw,
    pitch: -15 * sway * RAD,
    stretch: [1 + 0.05 * crouch + 0.08 * flying, 1 - 0.13 * crouch + 0.004 * breathe, 1 + 0.05 * crouch],
    bones,
    camera: view,
    flash: smooth((t - leap.flash) / (leap.to - leap.flash)),
    opacity: 1 - smooth((t - leap.fade) / (leap.end - leap.fade)),
  };
}
