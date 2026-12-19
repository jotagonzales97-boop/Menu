/**
 * The mascot on the home page once the intro is over: she leaves her cell in the header logo, bounds across the
 * first screen and stays running beside the headline. Angles in degrees, times in seconds.
 */
import { intro } from './intro';

export const roam = {
  /** Wait in the logo before leaving, time on the ground before each hop, time in the air. */
  wait: 0.7,
  ground: 0.16,
  air: 0.44,
  /** How high a hop goes, as a share of its length. */
  arc: 0.32,
  /**
   * Where each hop lands on the way: x as a share of the page width, then how far down from the logo to her
   * spot. The last hop, to the spot itself, is added after these.
   */
  path: {
    wide: [[0.37, 0.09], [0.5, 0.2], [0.41, 0.38], [0.52, 0.62], [0.63, 0.82]],
    narrow: [[0.16, 0.14], [0.72, 0.34], [0.28, 0.58], [0.2, 0.8]],
  },
  /** Screens narrower than this take the narrow path. */
  narrowBelow: 860,
  /** Heading towards each side of the screen (0 = the logo's profile), in three quarters so her legs show. */
  yaw: { left: 18, right: 162 },
  /** Seen from a little above once she is out. */
  elevation: 20,
  /** The gallop on her spot: gathered, hind legs drive, stretched out in the air, front paws land. */
  run: {
    period: 0.46,
    blend: 0.35,
    /** The logo pose sits upright: running, the whole body tips forward until the back lies almost level. */
    climb: 52,
    bob: 0.08,
    stretch: 0.36,
    /** How much of that stretch each bone takes by moving away from the one before it. */
    spine: [['pecho', 1.3], ['cabeza', 0.7], ['cola_1', 0.25], ['cola_2', 0.4], ['cola_3', 0.4]] as [string, number][],
    /** How much of the limbs' growth goes into their thickness. */
    girth: 0.15,
    /** How much longer her legs get as she throws them out. */
    limbs: 0.75,
    ears: -30,
    poses: [
      { pitch: 8, chest: 16, hips: -10, front: -16, hind: -34, tail: -16 },
      { pitch: -8, chest: -2, hips: 4, front: -62, hind: 40, tail: -30 },
      { pitch: 0, chest: -16, hips: 12, front: -96, hind: 84, tail: -44 },
      { pitch: 14, chest: 0, hips: 0, front: -52, hind: 30, tail: -28 },
    ],
  },
  /** Picture: model units that fit the square canvas, and height of the logo drawing's cell in those units. */
  view: 3.5,
  cell: 2.5,
  /** How far down her spot the floor under her paws is, as a share of its side. */
  floor: 0.94,
  poses: intro.poses,
  middle: intro.middle,
  contacts: intro.contacts,
};
