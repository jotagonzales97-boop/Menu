/**
 * The three.js side of the intro: the container as solid letters, and the mascot (white strokes, its inside
 * painted like the black background so it hides what is behind), drawn apart and laid over the container.
 */
import * as THREE from 'three';
import { intro } from '@/config/intro';
import { theme } from '@/config/theme/tokens';
import { frameAt } from '@/core/intro/choreography';
import type { Model } from '@/core/intro/model';
import { createPainter, dress, mascot } from '../mascot';

/** Width of the black rim around the body, in logo drawing pixels. */
const RIM = 14;

function container(): THREE.Group {
  const { frame, windows, letters, pxPerUnit, origin, z, depth } = intro.lockup;
  const points = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => new THREE.Vector2((x - origin[0]) / pxPerUnit, (origin[1] - y) / pxPerUnit));
  const shape = (outline: [number, number][], holes: [number, number][][]) => {
    const s = new THREE.Shape(points(outline));
    s.holes = holes.map((h) => new THREE.Path(points(h)));
    return s;
  };
  const shapes = [shape(frame, windows), ...letters.map((l) => shape(l.outline, l.holes))];
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false }), [
    new THREE.MeshBasicMaterial({ color: theme.color.brandWhite }),
    new THREE.MeshBasicMaterial({ color: theme.color.brandMuted }), // the sides give it depth seen from the side
  ]);
  mesh.position.z = z - depth;
  return new THREE.Group().add(mesh);
}

/** A soft patch of light on the floor under her: it is what tells how high she is on a black screen. */
function shadow(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const side = 64;
  const data = new Uint8Array(side * side * 4);
  for (let i = 0; i < side * side; i++) {
    const r = Math.hypot((i % side) / (side - 1) - 0.5, Math.floor(i / side) / (side - 1) - 0.5) * 2;
    data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 1.5)], i * 4);
  }
  const map = new THREE.DataTexture(data, side, side);
  map.needsUpdate = true;
  const material = new THREE.MeshBasicMaterial({ map, color: theme.color.brandMutedOnDark, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export interface IntroStage {
  /** Draws second `t` and tells how far the white has spread, from where (0..1 of the screen), and how much of the overlay is left. */
  draw(t: number): { flash: number; opacity: number; x: number; y: number };
  resize(width: number, height: number): void;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, model: Model): IntroStage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // only pure brand colours: nothing to convert
  THREE.ColorManagement.enabled = false;
  renderer.autoClear = false;

  const camera = new THREE.PerspectiveCamera(intro.camera.fov, 1, 0.05, 600);
  const back = new THREE.Scene().add(container());
  const figure = mascot(model, theme.color.brandWhite, theme.color.brandBlack);
  const tilt = new THREE.Group().add(figure.body);
  const root = new THREE.Group().add(tilt);
  tilt.position.y = intro.middle;
  figure.body.position.y = -intro.middle;
  const floor = shadow();
  back.add(floor);
  const front = new THREE.Scene().add(root);

  const painter = createPainter(renderer, RIM, false);
  const local = new THREE.Vector3();

  return {
    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      painter.resize();
    },
    draw(t) {
      const f = frameAt(intro, t, camera.aspect, model.bones);
      root.position.set(...f.position);
      root.rotation.y = f.yaw;
      tilt.rotation.z = f.pitch;
      for (const [name, [y, z]] of Object.entries(f.bones)) figure.bones.get(name)?.rotation.set(0, y, z, 'YZX');
      camera.position.set(...f.camera.position);
      camera.lookAt(...f.camera.target);
      const lift = Math.min(1, Math.max(0, f.height / 1.6));
      floor.position.set(f.position[0] - 0.1 * Math.cos(f.yaw), 0.004, f.position[2] + 0.1 * Math.sin(f.yaw));
      floor.scale.setScalar(1.1 + 0.5 * lift);
      floor.material.opacity = 0.42 * (1 - 0.75 * lift);

      const profile = dress(figure, camera, root, f.yaw);

      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(back, camera);
      painter.paint(front, camera, Math.max(camera.position.distanceTo(tilt.getWorldPosition(local)), 0.5), profile);
      figure.bones.get('ojo_L')!.getWorldPosition(local).project(camera);
      // kept on screen as she passes the lens; from the middle if the eye ends up behind it
      const ahead = local.z < 1;
      const on = (v: number) => THREE.MathUtils.clamp((v + 1) / 2, 0, 1);
      return { flash: f.flash, opacity: f.opacity, x: ahead ? on(local.x) : 0.5, y: ahead ? on(-local.y) : 0.5 };
    },
    dispose() {
      for (const s of [back, front]) {
        s.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            for (const m of [o.material].flat()) {
              (m as THREE.MeshBasicMaterial).map?.dispose();
              m.dispose();
            }
          }
        });
      }
      painter.dispose();
      renderer.dispose();
      THREE.ColorManagement.enabled = true;
    },
  };
}
