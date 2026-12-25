/**
 * The mascot asleep on the lodging photo of the home page: she hops in from the left onto her little bed, turns
 * round once, curls up with her tail around her and dozes off. Angles in degrees, times in seconds, places as
 * shares of the photo.
 */
import { roam } from './roam';

/** Bone -> turn around y, around z, roll. */
type Turns = Record<string, [number, number, number?]>;

/** `name_` stands for both sides. */
const sides = (turns: Turns): Turns =>
  Object.fromEntries(Object.entries(turns).flatMap(([name, v]) => (name.endsWith('_') ? [[`${name}L`, v], [`${name}R`, v]] : [[name, v]])));

export const sleep = {
  /** The hops are those of the first screen (see roam.ts), lower. */
  hops: { ...roam, wait: 0.2, ground: 0.14, air: 0.38, arc: 0.34, elevation: 22 },
  count: 3,
  /** Where she lies down: her paws, from the left and from the top of the photo. */
  spot: { x: 0.5, y: 0.84 },
  /** How long one breath takes. */
  breath: 3.6,
  /** How big she is: `roam.view` model units as a share of the photo's height. */
  size: 0.9,
  /** How long turning round, curling up and then closing her eyes take. */
  round: 1.3,
  settle: 1.2,
  doze: 0.8,
  /** Her bed, a round cushion: half its width, how thick its edge is, how high the middle lies and how far she sinks into it (model units). */
  bed: { radius: 1.08, edge: 0.23, seat: 0.17, sink: 0.05 },
  /**
   * The cloth round her bed, in stitches: how wide a piece is and how many times it goes round, how many rows go
   * round the edge, the row where the creatures start, how far the cloth is turned to leave them on the outside (1 = all
   * the way round the edge), and the creatures themselves.
   */
  weave: {
    tile: 40,
    times: 5,
    rows: 44,
    first: 13,
    turn: 0.5,
    figures: [
      { at: 1, rows: ['#.#.........', '###........#', '.##.......##', '.##.......#.', '.##########.', '.##########.', '..########..', '..#.#..#.#..', '..#.#..#.#..', '..#.#..#.#..'] },
      { at: 15, light: true, rows: ['', '', '..#..', '.#.#.', '#...#', '.#.#.', '..#..'] },
      { at: 22, rows: ['#....#....#', '##..###..##', '###.###.###', '###########', '.#########.', '..#######..', '....###....', '...#####...', '..#.#.#.#..', '.#..#.#..#.'] },
      { at: 35, light: true, rows: ['', '', '..#..', '.#.#.', '#...#', '.#.#.', '..#..'] },
    ] as { at: number; rows: string[]; light?: boolean }[],
  },
  /** Little woollen balls at the foot of the bed. */
  pompoms: { count: 36, size: 0.07 },
  yaw: 22,
  /** The curled posture: a round back, the head on her paws, the tail around her. */
  curled: {
    pitch: 22,
    turns: sides({
      cadera: [0, 2],
      lomo: [0, 20],
      pecho: [0, 26],
      cabeza: [18, -40],
      oreja_: [0, -40],
      muslo_: [0, -26],
      pierna_: [0, 6],
      pie_: [0, -2],
      brazo_: [0, -48],
      mano_: [0, 20],
      // rolled flat on the cushion, its own bend brings it round to her nose
      cola_1: [-52, -22, 86],
      cola_2: [0, 34],
      cola_3: [0, 30],
      cola_4: [0, 14],
    }),
  },
  /** How open the eyes stay: slits. */
  lids: 0.12,
};
