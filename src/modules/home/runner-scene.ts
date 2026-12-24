/** The three.js side of the mascot on the home page: on a clear ground, alone or on her bed. */
import * as THREE from 'three';
import { theme } from '@/config/theme/tokens';
import { roam } from '@/config/roam';
import type { Model } from '@/core/intro/model';
import type { Roam } from '@/core/mascot/roam';
import { dispose, lights, mascot } from './mascot';

const FOV = 20;
const RAD = Math.PI / 180;
const SHADE = 0.62;

/** What the canvas shows: its height in model units and where the floor is, as a share of that height from the top. */
export interface View {
  height: number;
  floor: number;
}

export interface Bed {
  radius: number;
  edge: number;
  seat: number;
}

export interface RunnerStage {
  /** `x`: how far she is from the middle of the canvas, in model units. */
  draw(state: Roam, x?: number, breath?: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/** A soft round shadow. */
function shadow(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d')!;
  const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, theme.color.brandShade);
  fade.addColorStop(1, 'transparent');
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  return mesh;
}

/** The weave of the bed: rows of the logo's triangles and rhombuses, red on black. */
function weave(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const { brand, brandBlack, brandWhite } = theme.color;
  const shape = (fill: string, points: number[][]) => {
    c.fillStyle = fill;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x!, y!);
    c.fill();
  };
  c.fillStyle = brandBlack;
  c.fillRect(0, 0, 128, 256);
  for (const y of [0, 128]) {
    for (const [size, fill] of [[1, brand], [0.62, brandBlack], [0.3, brandWhite]] as const) {
      shape(fill, [[64, y + 64 - 46 * size], [64 + 46 * size, y + 64], [64, y + 64 + 46 * size], [64 - 46 * size, y + 64]]);
    }
    for (const x of [0, 128]) {
      shape(brand, [[x - 34, y + 4], [x + 34, y + 4], [x, y + 40]]);
      shape(brand, [[x - 34, y + 124], [x + 34, y + 124], [x, y + 88]]);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 2);
  map.anisotropy = 4;
  return map;
}

/** A round cushion with a raised edge all around, its near side in front of her. */
function bed({ radius, edge, seat }: Bed): THREE.Group {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, edge, 20, 72), new THREE.MeshLambertMaterial({ map: weave() }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = edge * 0.86;
  const dome = new THREE.SphereGeometry(radius, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const middle = new THREE.Mesh(dome, new THREE.MeshLambertMaterial({ color: theme.color.brandDeep }));
  middle.scale.y = seat / radius;
  const under = shadow();
  under.scale.setScalar(radius * 3.3);
  return new THREE.Group().add(under, rim, middle);
}

export function createRunner(canvas: HTMLCanvasElement, model: Model, view: View, cushion?: Bed): RunnerStage {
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
  if (cushion) scene.add(bed(cushion));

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
      for (const [name, bone] of figure.bones) {
        const [y, z, roll = 0] = turns[name] ?? [0, 0];
        bone.rotation.set(roll * RAD, y * RAD, z * RAD, 'YZX');
      }
      // seen from the side, the far ear peeps out before the near one, as in the logo
      const side = Math.cos(yaw * RAD);
      figure.bones.get('oreja_R')!.rotation.z += (1 + side) * 11 * RAD;
      figure.bones.get('oreja_L')!.rotation.z += (1 - side) * 11 * RAD;
      for (const name of ['ojo_L', 'ojo_R']) figure.bones.get(name)!.scale.set(1, lids, 1);
      figure.bones.get('lomo')!.scale.set(1 + 0.012 * breath, 1 + 0.02 * breath, 1 + 0.035 * breath);
      under.visible = !cushion;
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
