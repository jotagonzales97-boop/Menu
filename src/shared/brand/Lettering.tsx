import { assets } from '@/config/assets';
import { intro } from '@/config/intro';
import { site as T } from '@/config/strings/site';

const { frame, windows, letters } = intro.lockup;
/** The outlines are on the pixel grid of the logo picture, four to a pixel. */
const [width, height] = [760 * 4, 147 * 4];

const ring = (points: readonly (readonly [number, number])[]) => `M${points.join('L')}Z`;
const d = [ring(frame), ...windows.map(ring), ...letters.flatMap((l) => [ring(l.outline), ...l.holes.map(ring)])].join('');

/**
 * The logo with its container drawn from the outlines of the intro, and the mascot as a picture of her own in
 * her cell: when she goes out on the page the cell stays, framed and empty.
 */
export const Lettering = ({ cls }: { cls: string }) => (
  <span class={cls} role="img" aria-label={T.brand}>
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={d} fill="currentColor" fill-rule="evenodd" />
    </svg>
    <i style={{ maskImage: `url(${assets.site.logo})`, WebkitMaskImage: `url(${assets.site.logo})` }} />
  </span>
);
