import { intro } from '@/config/intro';
import { site as T } from '@/config/strings/site';

const { windows, letters } = intro.lockup;
const name = windows[1]!;
/** The band of the logo around the name, as thick as in the whole lockup. */
const edge = intro.lockup.frame[0]![1];
const rim = name[0]![1] - edge;
const [left, top] = [name[0]![0] - rim, edge];
const [right, bottom] = [name[2]![0] + rim, name[2]![1] + rim];

const ring = (points: readonly (readonly [number, number])[]) => `M${points.join('L')}Z`;
const d = [ring([[left, top], [right, top], [right, bottom], [left, bottom]]), ring(name), ...letters.flatMap((l) => [ring(l.outline), ...l.holes.map(ring)])].join('');

/** The name in its container and nothing else, drawn from the same outlines as the intro. */
export const Lettering = ({ cls }: { cls: string }) => (
  <svg class={cls} viewBox={`${left} ${top} ${right - left} ${bottom - top}`} role="img" aria-label={T.brand}>
    <path d={d} fill="currentColor" fill-rule="evenodd" />
  </svg>
);
