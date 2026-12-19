/**
 * The mascot in three.js, as both the intro and the home page draw it: the skinned model, the parts that only
 * serve some angles, and the pass that tidies its strokes on screen (hairline gaps filled, loose hairs dropped,
 * as design/chinchilla/clean.py does) with a rim around the body.
 */
import * as THREE from 'three';
import { turnY, type Vec3 } from '@/core/intro/choreography';
import type { Model } from '@/core/intro/model';

/** Gap filling and hair dropping, in pixels of the logo drawing the model was made from. */
const FILL = 2;
const DROP = 1.5;
/** Model units per logo drawing pixel. */
const DRAWING_PX = 1 / 500;

export type Figure = ReturnType<typeof mascot>;

/** The skinned mascot: its strokes in `ink`, its inside in `fill` so it hides what is behind. */
export function mascot(model: Model, ink: string, fill: string) {
  const bones = model.bones.map((b) => Object.assign(new THREE.Bone(), { name: b.name }));
  model.bones.forEach((b, i) => {
    const up = model.bones[b.parent]?.head ?? [0, 0, 0];
    bones[i]!.position.set(b.head[0] - up[0], b.head[1] - up[1], b.head[2] - up[2]);
    if (b.parent >= 0) bones[b.parent]!.add(bones[i]!);
  });
  const body = new THREE.Group().add(...bones.filter((_, i) => model.bones[i]!.parent < 0));
  body.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  const materials = {
    ink: new THREE.MeshBasicMaterial({ color: ink, side: THREE.DoubleSide }),
    hull: new THREE.MeshBasicMaterial({ color: ink, side: THREE.FrontSide }),
    core: new THREE.MeshBasicMaterial({ color: fill, side: THREE.DoubleSide }),
  };
  const meshes = new Map<string, THREE.SkinnedMesh>();
  for (const part of model.parts) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(part.position, 3));
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(part.skinIndex, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(part.skinWeight, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(part.index, 1));
    const mesh = new THREE.SkinnedMesh(geometry, materials[part.kind]);
    mesh.frustumCulled = false;
    mesh.bind(skeleton, new THREE.Matrix4());
    meshes.set(part.name, mesh);
    body.add(mesh);
  }
  return { body, meshes, bones: new Map(bones.map((b) => [b.name, b])) };
}

/**
 * Grows or shrinks the white strokes along one axis. The last pass (halo > 0) lays them over the screen with a
 * black rim around the body, so the mascot reads apart from the white letters behind.
 */
const morph = () =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, texel: { value: new THREE.Vector2() }, radius: { value: 0 }, grow: { value: true }, halo: { value: 0 }, invert: { value: false } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 texel; uniform int radius; uniform bool grow; uniform float halo; uniform bool invert; varying vec2 v;
      void main() {
        vec4 here = texture2D(map, v);
        float w = here.r;
        for (int i = 1; i <= 8; i++) {
          if (i > radius) break;
          float p = texture2D(map, v + texel * float(i)).r, m = texture2D(map, v - texel * float(i)).r;
          w = grow ? max(w, max(p, m)) : min(w, min(p, m));
        }
        float cover = max(here.a, w);
        if (halo > 0.0) {
          for (int i = 0; i < 12; i++) {
            float a = float(i) * 0.5236;
            cover = max(cover, texture2D(map, v + texel * halo * vec2(cos(a), sin(a))).a);
          }
        }
        gl_FragColor = invert ? vec4(vec3(0.0), w) : vec4(vec3(w), cover);
      }`,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    transparent: true, // only then is the blending of the last pass honoured
  });

/** Seen from the side it is exactly the logo; turning, what only served the profile goes away. */
export function dress(figure: Figure, camera: THREE.Camera, root: THREE.Object3D, yaw: number, nearArm = false): boolean {
  const toward: Vec3 = [camera.position.x - root.position.x, 0, camera.position.z - root.position.z];
  const [x, , z] = turnY(toward, -yaw);
  const local = new THREE.Vector3(x, camera.position.y - root.position.y, z).normalize();
  const side = Math.abs(local.z);
  const profile = side > Math.cos(THREE.MathUtils.degToRad(16));
  const face = THREE.MathUtils.clamp((1 - side) / 0.14, 0, 1);
  for (const s of 'LR') {
    figure.bones.get(`pliegue_${s}`)?.scale.setScalar(Math.max(1 - face, 0.001));
    const arm = figure.meshes.get(`dibujo_arm_${s}`);
    if (arm) arm.visible = nearArm || !(side > 0.35 && s === (local.z > 0 ? 'L' : 'R'));
  }
  for (const [name, mesh] of figure.meshes) if (name.startsWith('frente_')) mesh.visible = !profile;
  return profile;
}

/**
 * Draws the mascot apart and lays it, tidied, over whatever is on screen. `rim` is the width of the border
 * around the body in logo drawing pixels; `invert` keeps only the strokes, black, with nothing behind them.
 */
export function createPainter(renderer: THREE.WebGLRenderer, rim: number, invert: boolean) {
  const targets = [new THREE.WebGLRenderTarget(1, 1, { samples: 4 }), new THREE.WebGLRenderTarget(1, 1), new THREE.WebGLRenderTarget(1, 1)];
  const pass = morph();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass);
  quad.frustumCulled = false;
  const screen = new THREE.Scene().add(quad);
  const size = new THREE.Vector2();

  return {
    size,
    resize() {
      renderer.getDrawingBufferSize(size);
      for (const t of targets) t.setSize(size.x, size.y);
    },
    /** `distance` from the camera to the body, `profile` when it is seen exactly from the side. */
    paint(scene: THREE.Scene, camera: THREE.PerspectiveCamera, distance: number, profile: boolean) {
      renderer.setRenderTarget(targets[0]!);
      renderer.clear();
      renderer.render(scene, camera);
      const pixelsPerUnit = size.y / (2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const pixels = pixelsPerUnit * DRAWING_PX;
      const fill = profile ? 0 : Math.min(8, Math.round(FILL * pixels));
      const drop = profile ? 0 : Math.min(8 - fill, Math.round(DROP * pixels));
      let source = targets[0]!;
      let next = 1;
      const run = (grow: boolean, radius: number, x: number, y: number, target: THREE.WebGLRenderTarget | null) => {
        pass.uniforms.map!.value = source.texture;
        pass.uniforms.texel!.value.set(x / size.x, y / size.y);
        pass.uniforms.radius!.value = radius;
        pass.uniforms.grow!.value = grow;
        pass.blending = target ? THREE.NoBlending : THREE.NormalBlending;
        pass.uniforms.halo!.value = target ? 0 : Math.max(profile ? 0 : 2, rim * (profile ? 0 : pixels));
        pass.uniforms.invert!.value = !target && invert;
        if (!target) pass.uniforms.texel!.value.set(1 / size.x, 1 / size.y);
        renderer.setRenderTarget(target);
        renderer.render(screen, camera);
        if (target) source = target;
      };
      if (fill > 0) {
        for (const [grow, r] of [[true, fill], [false, fill + drop], [true, drop]] as const) {
          for (const [x, y] of [[1, 0], [0, 1]] as const) {
            run(grow, r, x, y, targets[next]!);
            next = next === 1 ? 2 : 1;
          }
        }
      }
      run(true, 0, 0, 0, null);
    },
    dispose() {
      quad.geometry.dispose();
      pass.dispose();
      for (const t of targets) t.dispose();
    },
  };
}
