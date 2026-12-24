/**
 * Value at `x` of a smooth curve through [x, y] points that never overshoots them (monotone cubic), so a
 * movement keeps its speed through a key instead of stopping at each one.
 */
export function curve(points: readonly (readonly number[])[], x: number): number {
  const last = points.length - 1;
  if (x <= points[0]![0]!) return points[0]![1]!;
  if (x >= points[last]![0]!) return points[last]![1]!;
  let i = 0;
  while (x > points[i + 1]![0]!) i++;
  const slope = (k: number): number => (points[k + 1]![1]! - points[k]![1]!) / (points[k + 1]![0]! - points[k]![0]!);
  const tangent = (k: number): number => {
    if (k === 0 || k === last) return 0;
    const a = slope(k - 1);
    const b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = points[i]! as [number, number];
  const [x1, y1] = points[i + 1]! as [number, number];
  const h = x1 - x0;
  const u = (x - x0) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * tangent(i) + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * h * tangent(i + 1);
}
