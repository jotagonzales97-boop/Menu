/**
 * The living room of the lodging in 3D, with the mascot and her bed on its floor. The room carries its own light
 * in its picture; she and the bed cast a real shadow on the floor, away from the window.
 */
import * as THREE from 'three';
import { roam } from '@/config/roam';
import { sleep } from '@/config/sleep';
import { theme } from '@/config/theme/tokens';
import type { RoomMesh } from '@/core/home/room';
import type { Model } from '@/core/intro/model';
import type { Asleep } from '@/core/mascot/sleep';
import { bed } from './bed';
import { dispose, lights, mascot, pose } from './mascot';

const RAD = Math.PI / 180;
const SHADE = 0.62;
const NEAR = 0.12;
const FAR = 12;
const { photo, camera: lens, unit } = sleep.room;

export interface RoomStage {
  /** How many model units there are from the left edge of the picture to the bed. */
  readonly way: number;
  /** `sway`: where the viewer has moved to, -1 to 1 each way. */
  draw(state: Asleep, breath: number, sway: { x: number; y: number }): void;
  /** Where the Zs come out, as shares of the picture. */
  snore(): { x: number; y: number };
  resize(width: number, height: number): void;
  dispose(): void;
}

export async function createRoom(canvas: HTMLCanvasElement, model: Model, mesh: RoomMesh, picture: string): Promise<RoomStage> {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const map = await new THREE.TextureLoader().loadAsync(picture);
  map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(mesh.position, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(mesh.uv, 2));
  geometry.setIndex(new THREE.BufferAttribute(mesh.index, 1));
  const walls = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
  const room = new THREE.Mesh(geometry, walls);

  // the photo's camera, whose horizon is not in the middle of the picture
  const camera = new THREE.PerspectiveCamera();
  const k = NEAR / lens.focal;
  camera.projectionMatrix.makePerspective((-photo.width / 2) * k, (photo.width / 2) * k, lens.horizon * k, (lens.horizon - photo.height) * k, NEAR, FAR);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const eye = new THREE.Vector3(...lens.eye);
  const aim = new THREE.Quaternion().setFromEuler(new THREE.Euler(lens.pitch, -lens.yaw, 0, 'YXZ'));
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(aim);
  const up = new THREE.Vector3(0, 1, 0);
  const spot = new THREE.Vector3(sleep.room.bed.x, 0, sleep.room.bed.z);
  const ahead = spot.clone().sub(eye).setY(0).normalize();
  const seen = spot.clone().sub(eye).applyQuaternion(aim.clone().invert());
  /** Where the bed is in the photo, in pixels from the axis of the camera. */
  const place = { x: (seen.x / -seen.z) * lens.focal, y: (seen.y / -seen.z) * lens.focal };
  const bedRow = lens.horizon - place.y;

  // a corner of the floor of her own, in model units: x to the right of the picture, z towards the viewer
  const stage = new THREE.Group();
  stage.position.copy(spot);
  stage.rotation.y = -lens.yaw;
  stage.scale.setScalar(unit);
  const figure = mascot(model, { ink: theme.color.brandBlack, skin: theme.color.brandWhite, glint: theme.color.brandWhite, detail: 512, shade: SHADE });
  const tilt = new THREE.Group().add(figure.body);
  const root = new THREE.Group().add(tilt);
  tilt.position.y = roam.middle;
  figure.body.position.y = -roam.middle;
  figure.body.traverse((o) => (o.castShadow = o instanceof THREE.Mesh));
  const cushion = bed(sleep.bed);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.ShadowMaterial({ opacity: sleep.room.shadow, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.006;
  ground.receiveShadow = true;
  stage.add(ground, cushion.group, root);

  const sun = new THREE.DirectionalLight(theme.color.brandWhite, 0.35);
  sun.position.set(...sleep.room.light).add(spot);
  sun.target.position.copy(spot);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.01;
  Object.assign(sun.shadow.camera, { left: -2, right: 1, top: 1.4, bottom: -1.2, near: 0.5, far: 6 });
  const sky = lights(SHADE);
  for (const light of sky) if (light instanceof THREE.Light) light.intensity *= 0.92;
  const scene = new THREE.Scene().add(room, stage, sun, sun.target, ...sky);
  const bright = [...sky, sun].filter((l): l is THREE.Light => l instanceof THREE.Light).map((light) => ({ light, full: light.intensity }));

  const to = new THREE.Vector3();
  const from = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const mix = THREE.MathUtils.lerp;
  return {
    way: ((photo.width / 2 + place.x) / lens.focal) * -seen.z / unit,
    resize(width, height) {
      renderer.setSize(width, height, false);
    },
    draw(s, breath, sway) {
      const sunk = sleep.bed.seat * sleep.room.give * s.press;
      root.position.set(s.x, s.height - s.y - sunk, 0);
      root.rotation.y = s.yaw * RAD;
      tilt.rotation.z = s.pitch * RAD;
      pose(figure, s.turns, s.yaw, s.lids, breath);
      cushion.press(sleep.room.give * s.press);

      const { night, close } = sleep.room;
      walls.color.setScalar(mix(1, night.room, s.dusk));
      for (const { light, full } of bright) light.intensity = full * mix(1, night.her, s.dusk);

      camera.position.copy(eye).addScaledVector(ahead, close.metres * s.dusk).addScaledVector(right, sway.x * sleep.room.sway.x).addScaledVector(up, sway.y * sleep.room.sway.y);
      // wherever the viewer goes, the bed keeps its place in the picture
      from.set(place.x, lens.horizon - mix(bedRow, close.row, s.dusk), -lens.focal).normalize().applyQuaternion(aim);
      to.copy(spot).sub(camera.position).normalize();
      camera.quaternion.copy(aim).premultiply(turn.setFromUnitVectors(from, to));
      renderer.render(scene, camera);
    },
    snore() {
      to.set(sleep.room.snore[0], sleep.room.snore[1], 0);
      stage.localToWorld(to).project(camera);
      return { x: (to.x + 1) / 2, y: (1 - to.y) / 2 };
    },
    dispose() {
      dispose(scene);
      renderer.dispose();
      THREE.ColorManagement.enabled = true;
    },
  };
}
