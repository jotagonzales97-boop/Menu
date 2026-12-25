/** Her bed: a round cushion with the creatures of the Jalq'a cloths on its edge, painted stitch by stitch. */
import * as THREE from 'three';
import { sleep } from '@/config/sleep';
import { theme } from '@/config/theme/tokens';

/** Half its width, how thick its edge is and how high the middle lies. */
export interface Bed {
  radius: number;
  edge: number;
  seat: number;
}

/** A soft round shadow. */
export function shadow(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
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
export function bed({ radius, edge, seat }: Bed): { group: THREE.Group; press(much: number): void } {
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
  for (const mesh of [rim, middle, ...pompoms]) mesh.castShadow = mesh.receiveShadow = true;
  return {
    group: new THREE.Group().add(under, rim, middle, ...pompoms),
    press: (much) => middle.scale.setY((seat / radius) * (1 - much)),
  };
}
