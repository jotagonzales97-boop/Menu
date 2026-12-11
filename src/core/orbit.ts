/** Pure camera maths for the 3D stage: orbiting a target, fitting a frame, easing. No three.js here. */

export type Vec3 = [number, number, number];

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Slow start and end, 0..1 -> 0..1. */
export const easeInOut = (t: number): number => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** 0 until `from`, 1 after `to`, eased in between. Lets one progress value drive staggered parts. */
export const window01 = (p: number, from: number, to: number): number => easeInOut((p - from) / (to - from));

/**
 * Camera position on a sphere around `target` (y is up).
 * azimuth 0 = camera on the +x side; elevation 0 = horizon, PI/2 = straight down.
 */
export function orbitPosition(target: Vec3, azimuth: number, elevation: number, distance: number): Vec3 {
  const ce = Math.cos(elevation);
  return [
    target[0] + distance * ce * Math.cos(azimuth),
    target[1] + distance * Math.sin(elevation),
    target[2] + distance * ce * Math.sin(azimuth),
  ];
}

/**
 * Distance at which a rectangle of half-size (halfWidth x halfHeight), seen face-on,
 * fills the screen for a vertical field of view `fovDeg` and the given aspect (width / height).
 */
export function fitDistance(halfWidth: number, halfHeight: number, fovDeg: number, aspect: number): number {
  const t = Math.tan(toRad(fovDeg) / 2);
  const a = Math.max(aspect, 0.1);
  return Math.max(halfHeight / t, halfWidth / (t * a));
}
