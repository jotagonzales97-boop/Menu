/**
 * Woven cloth as small vector pictures: a figure is a list of rows where `#` is a stitch, and everything is drawn with
 * squares, so a strip weighs a few hundred bytes and stays sharp on any screen. Nothing here touches the browser.
 */
export type Figure = readonly string[];

/** One figure placed on a cloth, in stitches from its corner. */
export interface Placed {
  figure: Figure;
  x: number;
  y: number;
}

/** The stitches of some figures as one path: neighbours in a row are joined, so the picture stays short. */
export function stitches(placed: readonly Placed[]): string {
  let d = '';
  for (const { figure, x, y } of placed) {
    figure.forEach((row, r) => {
      for (const run of row.matchAll(/#+/g)) d += `M${x + run.index} ${y + r}h${run[0].length}v1h-${run[0].length}z`;
    });
  }
  return d;
}

/** Figures in a row with a gap after each: where they go, and how wide the row is until it starts again. */
export function row(figures: readonly Figure[], gap: number, rows: number): { placed: Placed[]; width: number } {
  let x = 0;
  const placed = figures.map((figure) => {
    const at = { figure, x, y: Math.round((rows - figure.length) / 2) };
    x += figure[0]!.length + gap;
    return at;
  });
  return { placed, width: x };
}

/** Rings of a rhombus around the middle: every `every` stitches, one or two of them thick. */
export function rings(size: number, every = 6, thick = 2): Figure {
  const c = (size - 1) / 2;
  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => (Math.round(Math.abs(x - c) + Math.abs(y - c)) % every < thick ? '#' : '.')).join(''));
}

export interface Thread {
  color: string;
  d: string;
  opacity?: number;
}

/** A piece of cloth as a picture for CSS. `cell`: how many pixels a stitch measures; `ns`: the name of the SVG language. */
export function picture(ns: string, cols: number, rows: number, cell: number, threads: readonly Thread[]): string {
  const paths = threads.map((t) => `<path fill="${t.color}"${t.opacity === undefined ? '' : ` fill-opacity="${t.opacity}"`} d="${t.d}"/>`).join('');
  const svg = `<svg xmlns="${ns}" width="${cols * cell}" height="${rows * cell}" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges">${paths}</svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
}

/** The digits of a figure and what goes between them (a point, a currency), each with a key that stays while it turns. */
export function reels(text: string): { digit: number | null; text: string }[] {
  return [...text].map((c) => ({ digit: c >= '0' && c <= '9' ? Number(c) : null, text: c }));
}

/** How strong the wave of a touch is on a stitch at `far` (0 to 1 of the way) when `t` (0 to 1) of the time has gone. */
export function wave(far: number, t: number, width = 0.22): number {
  const front = t * (1 + width);
  const behind = front - far;
  return behind < 0 || behind > width ? 0 : Math.sin((behind / width) * Math.PI);
}
