/**
 * The four stone portals of the city, cut out by tools/brand/cut_portals.py, which prints these numbers: `shape` is the
 * width over the height, and `photo` where the view goes (left, top, width, height, as shares of the portal).
 */
export const portals = {
  /** Golden and tall, with a saint over the door. Its opening is the smallest one. */
  barroco: { shape: 0.6707, photo: [0.2854, 0.5139, 0.4312, 0.4834] },
  /** A straight door under a pediment. */
  clasico: { shape: 0.8351, photo: [0.2654, 0.3405, 0.4711, 0.6541] },
  /** A round arch under a tiled roof. */
  libertad: { shape: 0.7953, photo: [0.2349, 0.3377, 0.5313, 0.6599] },
  /** A white arcade. Its opening is the widest one. */
  recoleta: { shape: 1.0067, photo: [0.1891, 0.1189, 0.6226, 0.8786] },
} satisfies Record<string, { shape: number; photo: [number, number, number, number] }>;

export type Stone = keyof typeof portals;
