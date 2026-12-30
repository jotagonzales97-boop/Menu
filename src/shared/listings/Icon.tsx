import { useId } from 'preact/hooks';
import { icons, type IconId, type IconShape } from '@/config/icons';

export type { IconId };

/**
 * A solid shape with the drawing cut into it: the cuts are a mask, so whatever is behind shows through them. The living
 * piece goes on top in `--scene-living` (red; black on what is red). It plays when its button is touched (loom/touch.ts).
 */
export function Icon({ id }: { id: IconId }) {
  const hole = `cut${useId()}`;
  const { t, w, k, r, a, move }: IconShape = icons[id];
  return (
    <svg class="ls-icon" data-move={move} viewBox="0 0 32 32" aria-hidden="true">
      {(k || a) && (
        <mask id={hole} maskUnits="userSpaceOnUse" x="-2" y="-2" width="36" height="36">
          <path d="M-2-2H34V34H-2Z" fill="white" />
          {k && <path d={k} fill="none" stroke="black" stroke-width="2" />}
          {a && <path d={a} fill="black" stroke="black" stroke-width="2.4" />}
        </mask>
      )}
      <g mask={k || a ? `url(#${hole})` : undefined}>
        {t && <path class="t" d={t} />}
        {w && <path class="w" d={w} />}
      </g>
      {r && <path class="r" pathLength={1} d={r} />}
      {a && <path class="a" d={a} />}
    </svg>
  );
}
