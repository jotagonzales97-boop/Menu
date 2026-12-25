/** Where the mascot's prints fall between one stop and the next. */
export interface Print {
  /** Shares of the column, from its left and its top. */
  x: number;
  y: number;
  /** Degrees off straight down. */
  turn: number;
}

/**
 * `bounds` leaps down a column, swinging once to each side, so that one column goes on where the last one ended.
 * `slope`: how much of the swing shows as a turn (the column is much taller than it is wide).
 */
export function trail({ bounds, swing, slope }: { bounds: number; swing: number; slope: number }): Print[] {
  return Array.from({ length: bounds }, (_, i) => {
    const y = (i + 0.5) / bounds;
    const a = y * Math.PI * 2;
    return { x: 0.5 + swing * Math.sin(a), y, turn: (-Math.atan(swing * Math.cos(a) * Math.PI * 2 * slope) * 180) / Math.PI };
  });
}
