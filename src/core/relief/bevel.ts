/** Turns a flat shape into a rounded relief: how much light each of its pixels gets. */

/** Distance, in pixels, from every pixel of the shape to the nearest one outside it (two chamfer passes). */
export function edgeDistance(alpha: ArrayLike<number>, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = (alpha[i] ?? 0) > 127 ? 1e6 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
  const pass = (from: number, step: number) => {
    for (let n = 0, i = from; n < d.length; n++, i += step) {
      const x = i % w;
      const y = (i - x) / w;
      if (d[i]! === 0) continue;
      d[i] = Math.min(d[i]!, at(x - step, y) + 1, at(x, y - step) + 1, at(x - step, y - step) + Math.SQRT2, at(x + step, y - step) + Math.SQRT2);
    }
  };
  pass(0, 1);
  pass(d.length - 1, -1);
  return d;
}

/** The column, from x0 to x1, that leaves `share` of the shape found between them on its left. */
export function cutColumn(alpha: ArrayLike<number>, w: number, h: number, x0: number, x1: number, share: number): number {
  const columns: number[] = [];
  for (let x = x0; x < x1; x++) {
    let sum = 0;
    for (let y = 0; y < h; y++) sum += alpha[y * w + x] ?? 0;
    columns.push(sum);
  }
  let left = columns.reduce((a, b) => a + b, 0) * share;
  return x0 + columns.findIndex((c) => (left -= c) <= 0);
}

/**
 * Light on each pixel, from -1 (turned away) to 1 (facing the lamp); the flat top of the shape is 0.
 * `radius` is the width of the rounded rim and (lx, ly) points towards the lamp, y growing downwards.
 */
export function bevelLight(alpha: ArrayLike<number>, w: number, h: number, radius: number, lx: number, ly: number): Float32Array {
  const d = edgeDistance(alpha, w, h);
  // a quarter circle: steep at the edge, level where the rim ends
  const height = d.map((v) => {
    const t = 1 - Math.min(v, radius) / radius;
    return radius * Math.sqrt(1 - t * t);
  });
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : height[y * w + x]!);
  const length = Math.hypot(lx, ly) || 1;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!d[y * w + x]) continue;
      const gx = (at(x + 1, y) - at(x - 1, y)) / 2;
      const gy = (at(x, y + 1) - at(x, y - 1)) / 2;
      // the surface leans away from the side it climbs to
      out[y * w + x] = -(gx * lx + gy * ly) / length / Math.hypot(gx, gy, 1);
    }
  }
  return out;
}
