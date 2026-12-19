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
      { t: 1.3, theta: 5, phi: 3, at: [6.61, 1.1, -0.6], fit: [17, 4] },
      { t: 2.9, theta: 22, phi: 20, at: [5.6, 0.8, 0], fit: [17.5, 6] },
      { t: 4.3, theta: 27, phi: 21, at: [5, 0.6, 1.2], fit: [17, 7] },
      { t: 5.45, theta: 25, phi: 16, at: [1.4, 0.9, 5], fit: [7.5, 4.6] },
    ],
  },
  /** When the head turns to the viewer (seconds) and how far (degrees). */
  look: { start: 0.9, end: 1.7, yaw: 38 },
  /**
   * Jumps: leaves the ground at `from`, lands at `to`; ground point [x, z], height and body heading (degrees).
   * The heading keeps the logo's side towards the camera (three quarters): she is never seen head on.
   */
  hops: [
    { from: 2.2, to: 2.82, at: [0.1, 1.5], height: 1.05, yaw: 73 },
    { from: 3.14, to: 3.66, at: [0.3, 2.9], height: 0.6, yaw: 73 },
    { from: 3.94, to: 4.46, at: [0.5, 4.1], height: 0.6, yaw: 73 },
    { from: 4.72, to: 5.22, at: [0.8, 5.3], height: 0.55, yaw: 73 },
  ],
  /** The last leap goes into the lens: white on screen, then the page shows through. */
  leap: { from: 5.62, to: 6.3, height: 0.5, flash: 6.08, fade: 6.45, end: 7.05 },
};
