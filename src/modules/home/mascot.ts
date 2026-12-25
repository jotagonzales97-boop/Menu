/**
 * The mascot in three.js, as the intro and the home page draw her: a closed body with bones, the logo painted
 * on her skin, a soft light that gives her volume and an ink line around her, as thick as the logo's.
 */
import * as THREE from 'three';
import type { Model, Skin } from '@/core/intro/model';
import type { Turns } from '@/core/mascot/rig';

const RAD = Math.PI / 180;

export type Figure = ReturnType<typeof mascot>;

export interface Look {
  /** The colour of the drawing and the one of the skin under it. */
  ink: string;
  skin: string;
  /** The spark in her eyes. */
  glint: string;
  /** Longest side of each drawing, in texture pixels. */
  detail: number;
  /** How bright she is on the side away from the light (1 = flat, no volume). */
  shade: number;
}

/** Paints one part's drawing; its texture covers the part's box exactly. */
function paint({ box, shapes }: Skin, look: Look): THREE.CanvasTexture {
  const [x0, y0, x1, y1] = box;
  const k = look.detail / Math.max(x1 - x0, y1 - y0);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((x1 - x0) * k);
  canvas.height = Math.round((y1 - y0) * k);
  const c = canvas.getContext('2d')!;
  c.fillStyle = look.skin;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.beginPath();
  for (const s of shapes) {
    c.moveTo((s[0]! - x0) * k, (y1 - s[1]!) * k);
    for (let i = 2; i < s.length; i += 2) c.lineTo((s[i]! - x0) * k, (y1 - s[i + 1]!) * k);
    c.closePath();
  }
  c.fillStyle = look.ink;
  c.fill('evenodd');
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}

/** Pushes the surface out along its normals: seen from inside, that is the line around her. */
const rimmed = (ink: string, rim: number) => {
  const m = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${rim.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => `rim${rim}`;
  return m;
};

export function mascot(model: Model, look: Look) {
  const bones = model.bones.map((b) => Object.assign(new THREE.Bone(), { name: b.name }));
  model.bones.forEach((b, i) => {
    const up = model.bones[b.parent]?.head ?? [0, 0, 0];
    bones[i]!.position.set(b.head[0] - up[0], b.head[1] - up[1], b.head[2] - up[2]);
    if (b.parent >= 0) bones[b.parent]!.add(bones[i]!);
  });
  const body = new THREE.Group().add(...bones.filter((_, i) => model.bones[i]!.parent < 0));
  body.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  const skins = new Map(Object.entries(model.skins).map(([name, s]) => [name, new THREE.MeshLambertMaterial({ map: paint(s, look) })]));
  const solid = new THREE.MeshBasicMaterial({ color: look.ink });
  const glint = new THREE.MeshBasicMaterial({ color: look.glint });
  for (const part of model.parts) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(part.position, 3));
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(part.skinIndex, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(part.skinWeight, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(part.index, 1));
    geometry.computeVertexNormals();
    const skin = model.skins[part.skin];
    if (skin) {
      // the drawing is laid on her from the side, so in profile she is the logo
      const [x0, y0, x1, y1] = skin.box;
      const uv = new Float32Array((part.position.length / 3) * 2);
      for (let v = 0; v < uv.length / 2; v++) uv.set([(part.position[v * 3]! - x0) / (x1 - x0), (part.position[v * 3 + 1]! - y0) / (y1 - y0)], v * 2);
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    for (const material of [skins.get(part.skin) ?? (part.skin === 'brillo' ? glint : solid), ...(part.rim ? [rimmed(look.ink, part.rim)] : [])]) {
      const mesh = new THREE.SkinnedMesh(geometry, material);
      mesh.name = part.name;
      mesh.frustumCulled = false;
      mesh.bind(skeleton, new THREE.Matrix4());
      body.add(mesh);
    }
  }
  return { body, bones: new Map(bones.map((b) => [b.name, b])) };
}

/** Puts her in a posture; `yaw` is where she looks, `lids` how open her eyes are and `breath` from -1 to 1. */
export function pose(figure: Figure, turns: Turns, yaw: number, lids: number, breath: number): void {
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
}

/** Light from above and a little to the front; the ground gives some of it back. */
export function lights(shade: number): THREE.Object3D[] {
  const sky = new THREE.HemisphereLight(0xffffff, new THREE.Color().setScalar(shade), Math.PI);
  sky.position.set(-0.35, 1, 0.6);
  return [sky];
}

/** Frees everything a scene holds. */
export function dispose(scene: THREE.Object3D): void {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.MeshBasicMaterial[]) {
      m.map?.dispose();
      m.dispose();
    }
  });
}
