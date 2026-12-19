/** The facts written in relief. Lengths are fractions of the letter size. */
export const relief = {
  /** Rounded rim of the face. */
  rim: 0.035,
  /** Thickness of the letters, seen on their lower left. */
  depth: 0.07,
  /** Towards the lamp: up and to the right, so the shadows fall down and to the left. */
  light: { x: 0.6, y: -0.8 },
  /** How much the sides are darkened, and how far the rim goes to white or to black. */
  side: 0.58,
  highlight: 0.6,
  shade: 0.35,
  /** Cast shadows: one tight where the letters touch the panel, one long and soft. */
  shadows: [
    { x: -0.07, y: 0.09, blur: 0.06 },
    { x: -0.17, y: 0.2, blur: 0.16 },
  ],
} as const;
