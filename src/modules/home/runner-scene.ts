/** The three.js side of the mascot on the home page: on a clear ground, alone or on her bed. */
import * as THREE from 'three';
import { theme } from '@/config/theme/tokens';
import { roam } from '@/config/roam';
import { sleep } from '@/config/sleep';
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

type Paint = (fill: string, x: number, y: number, w?: number, h?: number) => void;

/** A piece of cloth `w` by `h` stitches, painted stitch by stitch; each one is a little darker at its foot, as in a real weave. */
function cloth(w: number, h: number, paint: (stitch: Paint) => void): THREE.CanvasTexture {
  const size = 8;
  const canvas = document.createElement('canvas');
  canvas.width = w * size;
  canvas.height = h * size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = theme.color.brandBlack;
  c.fillRect(0, 0, canvas.width, canvas.height);
  paint((fill, x, y, dx = 1, dy = 1) => {
    c.fillStyle = fill;
    c.fillRect(x * size, y * size, dx * size, dy * size);
  });
  c.fillStyle = theme.color.brandShadeSoft;
  for (let y = 0; y < h; y++) c.fillRect(0, y * size + size - 2, canvas.width, 2);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

/** The edge of the bed: creatures of the Jalq'a cloths walking round it, between two rows of steps. */
function edgeWeave(): THREE.CanvasTexture {
  const { brand, brandBlush } = theme.color;
  const { figures, tile, rows, first, times, turn } = sleep.weave;
  const map = cloth(tile, rows, (stitch) => {
    for (const { at, rows: figure, light } of figures) {
      figure.forEach((line, y) => [...line].forEach((on, x) => on === '#' && stitch(light ? brandBlush : brand, at + x, first + y)));
    }
    for (const [edge, way] of [[first - 3, -1], [first + 12, 1]] as const) {
      stitch(brand, 0, edge, tile);
      // stepped triangles, their point away from the creatures
      for (let x = 0; x < tile; x += 8) for (let k = 0; k < 3; k++) stitch(brand, x + k, edge + way * (k + 1), 7 - 2 * k);
      stitch(brandBlush, 0, edge + way * 5, tile);
    }
  });
  map.repeat.set(times, 1);
  map.offset.y = turn;
  return map;
}

/** The cushion in the middle: rhombuses one inside the other. */
function seatWeave(): THREE.CanvasTexture {
  const { brand, brandDeep, brandBlush } = theme.color;
  const n = 48;
  return cloth(n, n, (stitch) => {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = Math.floor(Math.abs(x - n / 2 + 0.5) + Math.abs(y - n / 2 + 0.5)) % 10;
        if (d !== 9) stitch(d === 7 ? brandBlush : d < 4 ? brandDeep : brand, x, y);
      }
    }
  });
}

/** A round cushion with a raised edge all around, its near side in front of her, and little pompoms at its foot. */
function bed({ radius, edge, seat }: Bed): THREE.Group {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, edge, 24, 96), new THREE.MeshLambertMaterial({ map: edgeWeave() }));
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = edge * 0.86;
  const dome = new THREE.SphereGeometry(radius, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  // the cloth lies flat on it, seen from above
  const at = dome.getAttribute('position');
  const uv = dome.getAttribute('uv');
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / radius / 2 + 0.5, at.getZ(i) / radius / 2 + 0.5);
  const middle = new THREE.Mesh(dome, new THREE.MeshLambertMaterial({ map: seatWeave() }));
  middle.scale.y = seat / radius;
  const under = shadow();
  under.scale.setScalar(radius * 3.3);
  const { count, size } = sleep.pompoms;
  const colours = [theme.color.brand, theme.color.brandBlush, theme.color.brandWhite];
  const ball = new THREE.SphereGeometry(size, 14, 10);
  const pompoms = colours.map((color, k) => {
    const mesh = new THREE.InstancedMesh(ball, new THREE.MeshLambertMaterial({ color }), count / colours.length);
    for (let i = 0; i < mesh.count; i++) {
      const a = ((i * colours.length + k) / count) * Math.PI * 2;
      mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * (radius + edge * 0.92), size, Math.sin(a) * (radius + edge * 0.92)));
    }
    return mesh;
  });
  return new THREE.Group().add(under, rim, middle, ...pompoms);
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
