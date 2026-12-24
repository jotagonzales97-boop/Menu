/**
 * The intro of the home page: the brand container drawn in 3D and the chinchilla that hops out of it
 * into the camera. All values live here; the motion math is in core/intro/choreography.ts.
 */
type Points = [number, number][];

const rect = (x0: number, y0: number, x1: number, y1: number): Points => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const move = (p: Points, dx: number): Points => p.map(([x, y]) => [x + dx, y]);

const e: Points = [[367, 135], [508, 135], [508, 165], [397, 165], [397, 253], [412, 253], [412, 195], [508, 195], [508, 225], [442, 225], [442, 255], [508, 255], [508, 285], [442, 285], [442, 373], [508, 373], [508, 405], [412, 405], [412, 287], [397, 287], [397, 433], [508, 433], [508, 465], [367, 465]];
const u: Points = [[781, 135], [813, 135], [813, 433], [897, 433], [897, 135], [929, 135], [929, 465], [781, 465]];
const s: Points = [[952, 135], [1092, 135], [1092, 165], [984, 165], [984, 283], [1095, 283], [1095, 465], [953, 465], [953, 433], [1063, 433], [1063, 315], [952, 313]];
const sTop: Points = [[997, 180], [1092, 180], [1092, 210], [1028, 210], [1028, 238], [1092, 238], [1092, 270], [997, 270]];
const sLow: Points = [[953, 328], [1048, 328], [1048, 418], [953, 418], [953, 388], [1018, 388], [1018, 360], [953, 360]];

/** Letters of "ME GUSTA SUCRE" traced from the brand logo (same pixel grid), each an outline and its holes. */
const letters: { outline: Points; holes?: Points[] }[] = [
  {
    outline: [[135, 135], [155, 132], [240, 215], [325, 132], [345, 135], [345, 463], [315, 463], [315, 262], [240, 335], [165, 262], [165, 463], [135, 463]],
    holes: [[[165, 187], [240, 260], [315, 187], [315, 218], [240, 292], [165, 218]]],
  },
  { outline: e },
  { outline: [[616, 135], [757, 135], [757, 165], [648, 165], [648, 433], [728, 433], [728, 309], [680, 308], [680, 277], [760, 277], [760, 465], [616, 465]] },
  { outline: u },
  { outline: rect(840, 268, 872, 408) },
  { outline: s },
  { outline: sTop },
  { outline: sLow },
  { outline: [[1120, 135], [1282, 135], [1282, 166], [1217, 166], [1217, 180], [1272, 180], [1272, 212], [1216, 212], [1216, 463], [1185, 463], [1185, 212], [1132, 212], [1132, 180], [1184, 180], [1184, 166], [1120, 166]] },
  {
    outline: [[1313, 135], [1440, 135], [1440, 463], [1408, 463], [1408, 354], [1328, 354], [1302, 468], [1272, 460], [1337, 166], [1313, 166]],
    holes: [
      [[1370, 166], [1408, 166], [1408, 265], [1347, 265]],
      [[1340, 297], [1408, 297], [1408, 324], [1334, 324]],
    ],
  },
  { outline: move(s, 598) },
  { outline: move(sTop, 598) },
  { outline: move(sLow, 598) },
  { outline: move(u, 932) },
  { outline: rect(1772, 270, 1804, 408) },
  { outline: [[1881, 135], [2022, 135], [2022, 165], [1913, 165], [1913, 433], [2022, 433], [2022, 465], [1881, 465]] },
  { outline: [[1925, 195], [2022, 195], [2022, 225], [1957, 225], [1957, 377], [2022, 377], [2022, 407], [1925, 407]] },
  {
    outline: [[2045, 135], [2138, 135], [2184, 181], [2184, 298], [2138, 348], [2112, 350], [2195, 447], [2172, 468], [2077, 372], [2077, 463], [2045, 463]],
    holes: [[[2077, 166], [2126, 166], [2152, 193], [2152, 288], [2126, 317], [2077, 317]]],
  },
  { outline: move(e, 1853) },
];

export const intro = {
  /** The container: a frame with the mascot's cell on the left and the name on the right (logo pixels, y down). */
  lockup: {
    frame: rect(24, 32, 3016, 560),
    windows: [rect(56, 64, 520, 528), rect(552, 64, 2984, 528)],
    letters: letters.map((l) => ({ outline: move(l.outline, 520), holes: (l.holes ?? []).map((h) => move(h, 520)) })),
    /** Logo pixels per world unit, and the logo pixel that sits at the world origin (under the mascot). */
    pxPerUnit: 186,
    origin: [290, 500] as const,
    /** Where the container stands behind the mascot, and how thick it is (world units). */
    z: -0.6,
    depth: 0.14,
  },
  camera: {
    fov: 30,
    /** Narrow screens come this much closer once the mascot is out, so it does not get lost. */
    portraitZoom: 0.78,
    /** time (s), orbit angle and elevation (degrees), point looked at, width and height that must fit. */
    keys: [
      { t: 0, theta: 0, phi: 0, at: [6.61, 1.1, -0.6], fit: [17.2, 4] },
      { t: 1.2, theta: 5, phi: 3, at: [6.61, 1.1, -0.6], fit: [16.8, 4] },
      { t: 2.3, theta: 21, phi: 19, at: [5, 0.8, 0], fit: [17.5, 6] },
      { t: 3.4, theta: 27, phi: 21, at: [3, 0.6, 1.8], fit: [16, 7] },
      { t: 4.6, theta: 26, phi: 16, at: [0.6, 0.8, 3.4], fit: [12, 6] },
    ],
  },
  /** World units per second squared: the flights are as high as their length of time allows. */
  gravity: 62,
  /** Height the body tilts around. */
  middle: 0.8,
  /** What can touch the floor: heel and toes, fingers, rump and the root of the tail (model x, y). */
  contacts: [
    { bone: 'cadera', x: 0.05, y: 0 },
    { bone: 'pie_L', x: 0.02, y: 0 },
    { bone: 'pie_L', x: -0.77, y: 0 },
    { bone: 'mano_L', x: -0.9, y: 0.44 },
    { bone: 'cola_1', x: 0.6, y: 0 },
  ],
  /** The postures of a bound, in degrees (see core/intro/choreography.ts for the signs). */
  poses: {
    sit: { pitch: 0, chest: 0, hips: 0, front: 0, hind: 0, tail: 0 },
    gather: { pitch: 10, chest: 16, hips: 2, front: 12, hind: -8, tail: 6 },
    push: { pitch: 28, chest: -6, hips: -6, front: -44, hind: 24, tail: -30 },
    stretch: { pitch: 38, chest: -14, hips: -8, front: -84, hind: 78, tail: -44 },
    reach: { pitch: 34, chest: 0, hips: 4, front: -34, hind: 6, tail: -34 },
    land: { pitch: 28, chest: 12, hips: 4, front: 14, hind: -22, tail: -8 },
    gathered: { pitch: 12, chest: 20, hips: 4, front: 10, hind: -4, tail: 10 },
  },
  /** The head: it turns to where she is about to go, the body follows and from there on she looks ahead. */
  look: [
    [0, 0],
    [0.7, 0],
    [1.05, 34],
    [1.35, 34],
    [1.62, 46],
    [2.05, 0],
  ],
  sniffs: [[1.08, 1.42]],
  /**
   * Hops: leaves the ground at `from`, lands at `to`; ground point [x, z] and body heading (degrees).
   * Every hop goes the way she faces (never on the spot), across the screen and towards the lens, in three
   * quarters: she is never seen head on. The first one turns out of the container, then a steady run.
   */
  hops: [
    { from: 1.65, to: 2.05, at: [-0.75, 0.85], yaw: 60 },
    { from: 2.45, to: 2.76, at: [-1.45, 2.06], yaw: 60 },
    { from: 2.9, to: 3.21, at: [-2.15, 3.27], yaw: 60 },
    { from: 3.35, to: 3.66, at: [-2.85, 4.48], yaw: 60 },
    { from: 3.8, to: 4.11, at: [-3.55, 5.69], yaw: 60 },
    { from: 4.25, to: 4.56, at: [-4.25, 6.9], yaw: 60 },
    { from: 4.7, to: 5.01, at: [-4.95, 8.11], yaw: 60 },
  ],
  momentum: { stance: 0.75, settle: 0.18 },
  /** No dive: she keeps hopping, the camera comes to her and goes into her eye, whose white becomes the page. */
  finale: { from: 3.5, to: 5.4, theta: 48, near: 0.6, phi: 5, flash: 5.2, fade: 5.75, end: 6.35 },
};
