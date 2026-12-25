/** The three.js side of the mascot on the home page: on a clear ground. */
import * as THREE from 'three';
import { theme } from '@/config/theme/tokens';
import { roam } from '@/config/roam';
import type { Model } from '@/core/intro/model';
import type { Roam } from '@/core/mascot/roam';
import { shadow } from './bed';
import { dispose, lights, mascot, pose } from './mascot';

const FOV = 20;
const RAD = Math.PI / 180;
const SHADE = 0.62;

/** What the canvas shows: its height in model units and where the floor is, as a share of that height from the top. */
export interface View {
  height: number;
  floor: number;
}

export interface RunnerStage {
  /** `x`: how far she is from the middle of the canvas, in model units. */
  draw(state: Roam, x?: number, breath?: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export function createRunner(canvas: HTMLCanvasElement, model: Model, view: View): RunnerStage {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 100);
  const distance = view.height / 2 / Math.tan((FOV / 2) * RAD);
  const look = (view.floor - 0.5) * view.height;
  const figure = mascot(model, { ink: theme.color.brandBlack, skin: theme.color.brandWhite, glint: theme.color.brandWhite, detail: 512, shade: SHADE });
  const tilt = new THREE.Group().add(figure.body);
  const root = new THREE.Group().add(tilt);
  tilt.position.y = roam.middle;
  figure.body.position.y = -roam.middle;
  const under = shadow();
  const scene = new THREE.Scene().add(root, under, ...lights(SHADE));

  return {
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    draw({ pitch, turns, yaw, elevation, height, lids, shadow: dark }, x = 0, breath = 0) {
      root.position.set(x, height, 0);
      root.rotation.y = yaw * RAD;
      tilt.rotation.z = pitch * RAD;
      pose(figure, turns, yaw, lids, breath);
      under.position.x = x;
      const near = Math.max(0, 1 - height * 0.9);
      under.scale.set(1.9 + height, 1.2 + height, 1);
      under.rotation.z = yaw * RAD;
      under.material.opacity = 0.6 * dark * near;
      camera.position.set(0, look + Math.sin(elevation * RAD) * distance, Math.cos(elevation * RAD) * distance);
      camera.lookAt(0, look, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      dispose(scene);
      renderer.dispose();
      THREE.ColorManagement.enabled = true;
    },
  };
}
