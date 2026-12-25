/** Address of a map that goes through the places in order; empty without places. */
export function routeUrl(base: string, stops: readonly string[], max: number): string {
  const way = stops.slice(0, max).map(encodeURIComponent);
  const end = way.pop();
  if (!end) return '';
  return `${base}&destination=${end}${way.length ? `&waypoints=${way.join('%7C')}` : ''}`;
}
