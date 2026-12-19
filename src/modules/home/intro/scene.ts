/**
 * The three.js side of the intro: the container as solid letters, and the mascot (white strokes, its inside
 * painted like the black background so it hides what is behind). The mascot is drawn apart and tidied on
 * screen (hairline gaps filled, loose hairs dropped, as design/chinchilla/clean.py does) before it is laid
 * over the container.
 */
import * as THREE from 'three';
import { intro } from '@/config/intro';
import { theme } from '@/config/theme/tokens';
import { frameAt, turnY, type Vec3 } from '@/core/intro/choreography';
import type { Model } from '@/core/intro/model';

/** Gap filling and hair dropping, in pixels of the logo drawing the model was made from. */
const FILL = 2;
const DROP = 1.5;
/** Width of the black rim around the body, same units. */
const RIM = 14;
/** Height the body tilts around, and the model units per logo drawing pixel. */
const MIDDLE = 0.8;
const DRAWING_PX = 1 / 500;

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

function mascot(model: Model) {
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
    ink: new THREE.MeshBasicMaterial({ color: theme.color.brandWhite, side: THREE.DoubleSide }),
    hull: new THREE.MeshBasicMaterial({ color: theme.color.brandWhite, side: THREE.FrontSide }),
    core: new THREE.MeshBasicMaterial({ color: theme.color.brandBlack, side: THREE.DoubleSide }),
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
  const eye = model.bones.find((b) => b.name === 'ojo_R')?.head ?? [0, 1.5, 0];
  return { body, meshes, bones: new Map(bones.map((b) => [b.name, b])), eye: eye as Vec3 };
}

/**
 * Grows or shrinks the white strokes along one axis. The last pass (halo > 0) lays them over the screen with a
 * black rim around the body, so the mascot reads apart from the white letters behind.
 */
const morph = () =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, texel: { value: new THREE.Vector2() }, radius: { value: 0 }, grow: { value: true }, halo: { value: 0 } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 texel; uniform int radius; uniform bool grow; uniform float halo; varying vec2 v;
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
        gl_FragColor = vec4(vec3(w), cover);
      }`,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    transparent: true, // only then is the blending of the last pass honoured
  });

export interface IntroStage {
  /** Draws second `t` and tells how white the screen is and how much of the overlay is left. */
  draw(t: number): { flash: number; opacity: number };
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
  const figure = mascot(model);
  const tilt = new THREE.Group().add(figure.body);
  const root = new THREE.Group().add(tilt);
  tilt.position.y = MIDDLE;
  figure.body.position.y = -MIDDLE;
  const front = new THREE.Scene().add(root);

  const targets = [new THREE.WebGLRenderTarget(1, 1, { samples: 4 }), new THREE.WebGLRenderTarget(1, 1), new THREE.WebGLRenderTarget(1, 1)];
  const pass = morph();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass);
  quad.frustumCulled = false;
  const screen = new THREE.Scene().add(quad);
  const size = new THREE.Vector2();
  const local = new THREE.Vector3();

  const tidy = (pixelsPerDrawingPx: number) => {
    const fill = Math.min(8, Math.round(FILL * pixelsPerDrawingPx));
    const drop = Math.min(8 - fill, Math.round(DROP * pixelsPerDrawingPx));
    let source = targets[0]!;
    let next = 1;
    const run = (grow: boolean, radius: number, x: number, y: number, target: THREE.WebGLRenderTarget | null) => {
      pass.uniforms.map!.value = source.texture;
      pass.uniforms.texel!.value.set(x / size.x, y / size.y);
      pass.uniforms.radius!.value = radius;
      pass.uniforms.grow!.value = grow;
      pass.blending = target ? THREE.NoBlending : THREE.NormalBlending;
      pass.uniforms.halo!.value = target ? 0 : Math.max(2, RIM * pixelsPerDrawingPx);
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
  };

  return {
    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(size);
      for (const t of targets) t.setSize(size.x, size.y);
    },
    draw(t) {
      const f = frameAt(intro, t, camera.aspect, figure.eye);
      root.position.set(...f.position);
      root.rotation.y = f.yaw;
      tilt.rotation.z = f.pitch;
      root.scale.set(...f.stretch);
      for (const [name, [y, z]] of Object.entries(f.bones)) figure.bones.get(name)?.rotation.set(0, y, z, 'YZX');
      camera.position.set(...f.camera.position);
      camera.lookAt(...f.camera.target);

      // Seen from the side it is exactly the logo; turning, what only served the profile goes away.
      const toward: Vec3 = [camera.position.x - root.position.x, 0, camera.position.z - root.position.z];
      const [x, , z] = turnY(toward, -f.yaw);
      local.set(x, camera.position.y - root.position.y, z).normalize();
      const side = Math.abs(local.z);
      const profile = side > Math.cos(THREE.MathUtils.degToRad(16));
      const face = THREE.MathUtils.clamp((1 - side) / 0.14, 0, 1);
      for (const s of 'LR') {
        figure.bones.get(`pliegue_${s}`)?.scale.setScalar(Math.max(1 - face, 0.001));
        const arm = figure.meshes.get(`dibujo_arm_${s}`);
        if (arm) arm.visible = !(side > 0.35 && s === (local.z > 0 ? 'L' : 'R'));
      }
      for (const [name, mesh] of figure.meshes) if (name.startsWith('frente_')) mesh.visible = !profile;

      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(back, camera);
      renderer.setRenderTarget(targets[0]!);
      renderer.clear();
      renderer.render(front, camera);
      const distance = Math.max(camera.position.distanceTo(tilt.getWorldPosition(local)), 0.5);
      const pixelsPerUnit = size.y / (2 * distance * Math.tan(THREE.MathUtils.degToRad(intro.camera.fov / 2)));
      tidy(profile ? 0 : pixelsPerUnit * DRAWING_PX);
      return { flash: f.flash, opacity: f.opacity };
    },
    dispose() {
      for (const s of [back, front, screen]) {
        s.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            for (const m of [o.material].flat()) m.dispose();
          }
        });
      }
      for (const t of targets) t.dispose();
      renderer.dispose();
      THREE.ColorManagement.enabled = true;
    },
  };
}
