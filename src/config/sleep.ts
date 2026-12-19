/**
 * The mascot asleep on the lodging photo of the home page: she hops in from the left, turns in the middle,
 * curls up and dozes off. Angles in degrees, times in seconds, places as shares of the photo.
 */
import { roam } from './roam';

export const sleep = {
  /** The hops are those of the home page (see roam.ts), lower and seen from less above. */
  hops: { ...roam, wait: 0.2, ground: 0.14, air: 0.38, arc: 0.3, elevation: 14 },
  count: 3,
  /** Where she lies down: her paws, from the left and from the top of the photo. */
  spot: { x: 0.5, y: 0.94 },
  /** Side of her square canvas as a share of the photo's height. */
  size: 0.85,
  /** How long curling up takes, and then closing her eyes. */
  settle: 0.9,
  doze: 0.7,
  /** The curled posture: a round back, the head hung over the paws, three quarters towards the viewer. */
  pose: { pitch: 22, chest: 24, hips: -8, front: 22, hind: -12, tail: 4 },
  yaw: 22,
  head: 16,
  /** How open the eyes stay: slits. */
  lids: 0.26,
  ears: -6,
  limbs: 0.8,
  stretch: 0.9,
};
