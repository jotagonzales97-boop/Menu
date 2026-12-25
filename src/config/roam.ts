/**
 * The mascot on the home page once the intro is over: she leaves her cell in the header logo, bounds across the
 * first screen and then runs round the photos, behind them and in front, stopping now and then to look at the
 * visitor. Angles in degrees, times in seconds.
 */
import { intro } from './intro';

/** Share of the stride, value. */
type Keys = [number, number][];
/** Heel (or wrist) from the hip (or shoulder), and which way the foot points: 180 ahead, 270 down. */
type Steps = { at: number; step: [number, number, number] }[];

const gait = {
  climb: 48,
  // one stride: 0 the hind legs push off, 0.2 stretched in the air, 0.4 the front paws land, 0.75 gathered in the air
  pitch: [[0, -9], [0.2, -3], [0.42, 9], [0.62, 6], [0.85, -7]] as Keys,
  chest: [[0, -4], [0.2, -12], [0.42, -4], [0.72, 24], [0.9, 10]] as Keys,
  hips: [[0, -6], [0.2, -8], [0.42, 0], [0.72, 14], [0.9, 4]] as Keys,
  tail: [[0, -36], [0.2, -52], [0.42, -60], [0.72, -38], [0.9, -30]] as Keys,
  height: [[0, 0.3], [0.2, 0.44], [0.42, 0.24], [0.6, 0.24], [0.75, 0.36], [0.9, 0.2]] as Keys,
  hind: [
    { at: 0, step: [0.62, -0.5, 300] },
    { at: 0.18, step: [0.92, -0.2, 338] },
    { at: 0.42, step: [0.62, -0.12, 312] },
    { at: 0.62, step: [0.02, -0.3, 226] },
    { at: 0.76, step: [-0.3, -0.46, 186] },
    { at: 0.88, step: [-0.02, -0.52, 206] },
  ] as Steps,
  front: [
    { at: 0, step: [-0.42, -0.16, 236] },
    { at: 0.2, step: [-0.56, -0.18, 208] },
    { at: 0.38, step: [-0.32, -0.46, 238] },
    { at: 0.6, step: [0.3, -0.46, 300] },
    { at: 0.76, step: [0.2, -0.3, 340] },
    { at: 0.9, step: [-0.16, -0.24, 286] },
  ] as Steps,
  late: { hind: 0.06, front: 0.11, tail: 0.07 },
  ears: -34,
  toe: [-0.76, 0.03] as [number, number],
  finger: [-0.9, 0.48] as [number, number],
};

export const roam = {
  /** Wait in the logo before leaving, time on the ground before each hop, time in the air. */
  wait: 0.7,
  ground: 0.16,
  air: 0.44,
  /** How high a hop goes, as a share of its length. */
  arc: 0.32,
  /**
   * Where each hop lands on the way: x as a share of the page width, then how far down from the logo to the front
   * of the photos. The last hop, to the front itself, is added after these.
   */
  path: {
    wide: [[0.64, 0.05], [0.8, 0.2], [0.88, 0.42], [0.8, 0.66], [0.64, 0.88]],
    narrow: [[0.3, 0.12], [0.84, 0.3], [0.88, 0.58], [0.76, 0.84]],
  },
  /** Screens narrower than this take the narrow path. */
  narrowBelow: 860,
  /** Heading towards each side of the screen (0 = the logo's profile), a little towards the viewer. */
  yaw: { left: 16, right: 164 },
  /** Seen from a little above once she is out. */
  elevation: 14,
  gait,
  /** One stride of the gallop, and how long the change from a hop, or a stop, to the gallop takes. */
  stride: 0.44,
  blend: 0.35,
  /**
   * The round: seconds per lap, half its width and half its depth as shares of the photo's width, how much
   * smaller she looks at the back, and the stop at the front.
   */
  lap: { takes: 6.4, x: 0.56, y: 0.15, far: 0.3 },
  /** On wide screens the round takes in the portals at the sides too, and she is seen between them. */
  wideLap: { takes: 10, x: 1.8 },
  stop: { takes: 3.4, look: 58, tilt: 9, blinks: [0.9, 1.15, 2.6], blink: 0.14 },
  /** Side of her canvas as a share of the middle portal's width on wide and narrow screens, and where the front of the round is, from the portal's top, in its heights. */
  size: { wide: 0.57, narrow: 0.73 },
  floor: 1.09,
  /** Picture: model units that fit the square canvas (room for the tail at full stretch), and height of the logo drawing's cell in those units. */
  view: 4.4,
  cell: 2.5,
  poses: intro.poses,
  middle: intro.middle,
  contacts: intro.contacts,
};
