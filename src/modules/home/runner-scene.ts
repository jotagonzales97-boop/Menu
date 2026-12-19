/** The three.js side of the mascot on the home page: black strokes on a clear ground, in a square canvas of its own. */
import * as THREE from 'three';
import { roam } from '@/config/roam';
import { theme } from '@/config/theme/tokens';
import { stand } from '@/core/intro/choreography';
import type { Model } from '@/core/intro/model';
import type { Roam } from '@/core/mascot/roam';
import { createPainter, dress, mascot } from './mascot';

const FOV = 24;
const RAD = Math.PI / 180;
/** Height the camera looks at: the floor then sits this share of the canvas below its middle. */
const EYE_LINE = 1.05;

/** What only sleep needs: the head hung further (degrees) and how open the eyes are (1 = as drawn). */
export interface Face {
  head: number;
  lids: number;
}

export interface RunnerStage {
  draw(state: Roam, face?: Face): void;
  resize(side: number): void;
  dispose(): void;
}

/** Where the floor under her is on the canvas, as a share of its side from the top. */
export const FLOOR = 0.5 + EYE_LINE / roam.view;

export function createRunner(canvas: HTMLCanvasElement, model: Model): RunnerStage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  THREE.ColorManagement.enabled = false;
  renderer.autoClear = false;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
  const distance = roam.view / 2 / Math.tan((FOV / 2) * RAD);
  // drawn white on black: the painter keeps the strokes, in black, and lets the page through everywhere else
  const figure = mascot(model, theme.color.brandWhite, theme.color.brandBlack);
  const tilt = new THREE.Group().add(figure.body);
  const root = new THREE.Group().add(tilt);
  tilt.position.y = roam.middle;
  figure.body.position.y = -roam.middle;
  const scene = new THREE.Scene().add(root);
  const painter = createPainter(renderer, 0, true);
  // where each bone rests, to lengthen the body by moving them apart
  const rest = new Map([...figure.bones].map(([name, bone]) => [name, bone.position.clone()]));

  return {
    resize(side) {
      renderer.setSize(side, side, false);
      painter.resize();
    },
    draw({ pose, yaw, elevation, stretch, bob, ears, limbs }, face = { head: 0, lids: 1 }) {
      for (const [name, share] of roam.run.spine) figure.bones.get(name)?.position.copy(rest.get(name)!).multiplyScalar(1 + (stretch - 1) * share);
      root.position.y = stand(roam, model.bones, pose) + bob;
      root.rotation.y = yaw * RAD;
      tilt.rotation.z = pose.pitch * RAD;
      tilt.scale.set(1, 2 - (1 + stretch) / 2, 1);
      const turns: [string, number][] = [
        ['cadera', pose.hips],
        ['pecho', pose.chest],
        ['cabeza', -0.65 * (pose.pitch + pose.chest + pose.hips) + face.head],
        ['cola_1', pose.tail * 0.7],
        ['cola_2', pose.tail * 0.8],
        ['cola_3', pose.tail * 1.1],
        ['pata_L', pose.hind],
        ['pata_R', pose.hind * 0.9],
        ['brazo_L', pose.front],
        ['brazo_R', pose.front * 0.85],
        ['oreja_L', ears],
        ['oreja_R', ears],
      ];
      for (const [name, z] of turns) figure.bones.get(name)?.rotation.set(0, 0, z * RAD);
      for (const name of ['pata_L', 'pata_R', 'brazo_L', 'brazo_R']) figure.bones.get(name)?.scale.set(limbs, 1 + (limbs - 1) * roam.run.girth, 1);
      for (const name of ['ojo_L', 'ojo_R']) figure.bones.get(name)?.scale.set(1, face.lids, 1);
      camera.position.set(0, EYE_LINE + Math.sin(elevation * RAD) * distance, Math.cos(elevation * RAD) * distance);
      camera.lookAt(0, EYE_LINE, 0);
      // a bare paw would read as a hole in the drawing: the near arm keeps its lines
      const profile = dress(figure, camera, root, yaw * RAD, true);
      renderer.setRenderTarget(null);
      renderer.clear();
      painter.paint(scene, camera, distance, profile);
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
      painter.dispose();
      renderer.dispose();
      THREE.ColorManagement.enabled = true;
    },
  };
}
