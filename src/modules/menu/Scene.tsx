import { assets } from "@/config/assets";
import { scene } from "@/config/scene";
import { S } from "@/config/strings";

/** The cafe table (Blender render) with the notebook as the only tappable thing. */
export function Scene({ onOpen }: { onOpen: (from: DOMRect) => void }) {
  const n = scene.notebook;
  return (
    <div class="scene-stage">
      <div class="scene" style={{ "--scene-ratio": scene.aspectRatio }}>
        <img
          class="scene__img"
          src={assets.scene.background}
          alt={S.menu.sceneLabel}
          decoding="async"
          fetchpriority="high"
          draggable={false}
        />
        <button
          type="button"
          class="scene__notebook"
          aria-label={S.menu.openNotebook}
          style={{
            left: `${n.x}%`,
            top: `${n.y}%`,
            width: `${n.width}%`,
            height: `${n.height}%`,
            transform: `rotate(${n.rotateDeg}deg)`,
          }}
          onClick={(e) => onOpen(e.currentTarget.getBoundingClientRect())}
        />
      </div>
    </div>
  );
}
