import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import type { PortalShape } from '@/config/home';

const share = (n: number): string => `${n * 100}%`;

/** A colonial portal of the city with what is seen through it: the picture sits behind the stone, a little larger than the opening. */
export function Portal({ portal, class: name = '', children }: { portal: PortalShape; class?: string; children?: ComponentChildren }) {
  const [left, top, width, height] = portal.photo;
  return (
    <div class={`hm-portal ${name}`} style={{ height: share(portal.height), aspectRatio: portal.shape }}>
      <div class="hm-portal__view" style={{ left: share(left), top: share(top), width: share(width), height: share(height) }}>
        {children}
      </div>
      <img class="hm-portal__stone" src={assets.portals[portal.stone]} alt="" />
    </div>
  );
}
