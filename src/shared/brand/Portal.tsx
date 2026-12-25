import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import { portals, type Stone } from '@/config/portals';

const share = (n: number): string => `${n * 100}%`;

interface Props {
  stone: Stone;
  /** One of the two, as a share of the box it stands in; the other one follows. */
  width?: number;
  height?: number;
  class?: string;
  /** Under the first screen: the stone waits until it is near. */
  lazy?: boolean;
  children?: ComponentChildren;
}

/** A colonial portal of the city with what is seen through it: the picture sits behind the stone, a little larger than the opening. */
export function Portal({ stone, width, height, class: name = '', lazy, children }: Props) {
  const { shape, photo } = portals[stone];
  const [left, top, w, h] = photo;
  // spans, so that it can stand inside a link
  return (
    <span class={`hm-portal ${name}`} style={{ aspectRatio: shape, ...(height ? { height: share(height) } : { width: share(width ?? 1) }) }}>
      <span class="hm-portal__view" style={{ left: share(left), top: share(top), width: share(w), height: share(h) }}>
        {children}
      </span>
      <img class="hm-portal__stone" src={assets.portals[stone]} alt="" loading={lazy ? 'lazy' : undefined} />
    </span>
  );
}
