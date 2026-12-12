import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { stage } from '@/config/stage';
import type { MenuData } from '@/core/menu/types';
import { clamp, easeInOut, lerp, orbitPosition, toRad } from '@/core/orbit';
import { createCard, loadCoverArt } from './card';
import type { OrderSummary, PanelId } from './menuSheet';
import { paperSettings } from './paper';
import { buildProps } from './props';
import { buildRoom, d, loadTextures, onTable } from './room';

type Focus = PanelId | 'detail' | 'product';

export type StageState = 'closed' | 'opening' | 'open' | 'closing';

export interface WorldEvents {
  onState(state: StageState): void;
  /** The visitor pressed Pay on the order panel. */
  onPay(order: OrderSummary): void;
  /** Which panel the camera is zoomed on and which one glows as the next step. */
  onGuide(focus: PanelId | null, glow: PanelId | null): void;
  /** How many items are in the order now (to show the Pay button). */
  onOrder(count: number): void;
}

export interface World {
  setOpen(open: boolean): void;
  /** Zoom on a panel, or back to the whole card with null. */
  focusPanel(panel: PanelId | null): void;
  /** Opens the payment screen for the current order. */
  requestPay(): void;
  setMenu(menu: MenuData): void;
  clearOrder(): void;
  dispose(): void;
}

const CAM = stage.camera;

/** Builds the 3D stage on `canvas`. Rejects if WebGL is not available. */
export async function createWorld(canvas: HTMLCanvasElement, events: WorldEvents): Promise<World> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = stage.light.exposure;

  const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  paperSettings.anisotropy = anisotropy;
  // The title font may still be loading; wait a moment for it, never forever.
  await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 800))]);
  const [textures, coverArt] = await Promise.all([loadTextures(anisotropy), loadCoverArt()]);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(stage.color.background);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = stage.light.environment;

  const root = new THREE.Group();
  scene.add(root);
  const lamp = buildRoom(root, textures);
  buildProps(root);

  // ------------------------------------------------------------------ the card on the table
  const card = createCard(coverArt, { onPay: (o) => events.onPay(o) });
  const spot = onTable(stage.card.f, stage.card.t);
  const unit = stage.card.unit;
  card.root.scale.setScalar(unit);
  card.root.position.copy(d(spot.x, spot.y, stage.room.tableTop)).add(new THREE.Vector3(0, 0.37 * unit, 0));
  // card x -> viewer's right (-z), card y -> toward the banquette (-x), card z -> up
  card.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)));
  root.add(card.root);

  // ------------------------------------------------------------------ lights
  const L = stage.light;
  scene.add(new THREE.HemisphereLight(stage.color.ambientSky, stage.color.ambientGround, L.ambient));
  const key = new THREE.DirectionalLight(stage.color.keyLight, L.key.intensity);
  key.position.copy(d(...L.key.pos));
  key.target.position.copy(card.root.position);
  key.castShadow = true;
  key.shadow.mapSize.set(L.shadowMap, L.shadowMap);
  const sc = key.shadow.camera;
  sc.left = sc.bottom = -0.9;
  sc.right = sc.top = 0.9;
  sc.near = 0.5;
  sc.far = 9;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.0015;
  const fill = new THREE.DirectionalLight(stage.color.fillLight, L.fill.intensity);
  fill.position.copy(d(...L.fill.pos));
  const rim = new THREE.DirectionalLight(stage.color.rimLight, L.rim.intensity);
  rim.position.copy(d(...L.rim.pos));
  scene.add(key, key.target, fill, rim);
  lamp.light.castShadow = false;

  // ------------------------------------------------------------------ camera
  const camera = new THREE.PerspectiveCamera(CAM.fov, 1, CAM.near, CAM.far);
  const view = { w: 1, h: 1 };
  // progress 0 = closed, 1 = open; the visitor's look-around offsets sit on top of the pose
  let guide: PanelId | null = null;
  const s = { p: 0, target: 0, r: 0, rt: 0, focus: null as Focus | null, az: 0, el: 0, zoom: 1, vaz: 0, vel: 0, dragging: false };
  let state: StageState = 'closed';

  interface Pose {
    az: number;
    el: number;
    dist: number;
    tgt: THREE.Vector3;
  }
  let poses: { closed: Pose; open: Pose; read: Record<Focus, Pose> } | null = null;
  /** The close-up pose eases toward the focused panel, so moving between panels is smooth. */
  let readPose: Pose | null = null;

  /**
   * Finds the camera distance and target so every frame point lands inside the screen with the
   * wanted margin, for the current aspect ratio. This is what keeps the card from being cut off
   * on phones, tall windows and desktop alike.
   */
  const fitPose = (cfg: { elevationDeg: number; azimuthDeg: number; margin: number; shiftY: number }, local: THREE.Vector3[]): Pose => {
    const az = toRad(cfg.azimuthDeg);
    const el = toRad(cfg.elevationDeg);
    const pts = local.map((v) => card.root.localToWorld(v.clone()));
    const tgt = pts.reduce((acc, v) => acc.add(v), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    const probe = new THREE.PerspectiveCamera(CAM.fov, view.w / view.h, 0.01, 50);
    const tanHalf = Math.tan(toRad(CAM.fov) / 2);
    // tall phone screens are width-limited: let the card use almost the full width
    const margin = cfg.margin * (view.w / view.h < 0.85 ? 1.12 : 1);
    let dist = 1.5;
    for (let i = 0; i < 10; i++) {
      const pos = orbitPosition([tgt.x, tgt.y, tgt.z], az, el, dist);
      probe.position.set(pos[0], pos[1], pos[2]);
      probe.lookAt(tgt);
      probe.updateMatrixWorld(true);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const v of pts) {
        const n = v.clone().project(probe);
        minX = Math.min(minX, n.x);
        maxX = Math.max(maxX, n.x);
        minY = Math.min(minY, n.y);
        maxY = Math.max(maxY, n.y);
      }
      dist = clamp(dist * Math.max((maxX - minX) / 2, (maxY - minY) / 2) / margin, 0.25, 8);
      const right = new THREE.Vector3().setFromMatrixColumn(probe.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(probe.matrixWorld, 1);
      tgt.addScaledVector(right, ((minX + maxX) / 2) * dist * tanHalf * probe.aspect);
      tgt.addScaledVector(up, ((minY + maxY) / 2 - cfg.shiftY) * dist * tanHalf);
    }
    return { az, el, dist, tgt };
  };

  const refit = (): void => {
    root.updateMatrixWorld(true);
    poses = { closed: fitPose(CAM.closed, card.framePoints('closed')), open: fitPose(CAM.open, card.framePoints('open')), read: { index: fitPose(CAM.read, card.framePoints('read', 'index')), centre: fitPose(CAM.info, card.framePoints('open', 'centre')), order: fitPose(CAM.read, card.framePoints('read', 'order')), detail: fitPose(CAM.detail, card.framePoints('read', 'centre')), product: fitPose(CAM.product, card.framePoints('product')) } };
  };

  const placeCamera = (): void => {
    if (!poses) return;
    const { closed: a, open: b } = poses;
    const c = readPose ?? b;
    const e = easeInOut(Math.min(1, s.p / 0.75));
    const r = easeInOut(s.r) * (s.p >= 1 ? 1 : 0);
    const az = lerp(lerp(a.az, b.az, e), c.az, r) + s.az;
    const el = clamp(lerp(lerp(a.el, b.el, e), c.el, r) + s.el, toRad(CAM.minElevationDeg), toRad(CAM.maxElevationDeg));
    const dist = lerp(lerp(a.dist, b.dist, e), c.dist, r) * s.zoom;
    const tgt = a.tgt.clone().lerp(b.tgt, e).lerp(c.tgt, r);
    const pos = orbitPosition([tgt.x, tgt.y, tgt.z], az, el, dist);
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(tgt);
  };

  const resize = (): void => {
    const rect = canvas.getBoundingClientRect();
    view.w = Math.max(2, Math.round(rect.width));
    view.h = Math.max(2, Math.round(rect.height));
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    camera.updateProjectionMatrix();
    refit();
    wake();
  };

  // ------------------------------------------------------------------ frame loop (only while something moves)
  let raf = 0;
  let last = 0;

  const asPanel = (f: Focus): PanelId => (f === 'detail' || f === 'product' ? 'centre' : f);

  const setGuide = (g: PanelId | null): void => {
    guide = g;
    card.setGuide(g);
    events.onGuide(s.rt > 0 && s.focus ? asPanel(s.focus) : null, g);
    wake();
  };

  /** Zooms on a panel (or back to the whole card) and moves the little tour along. */
  const focusOn = (id: Focus | null): void => {
    if (id === null) s.rt = 0;
    else {
      if (s.rt === 0 && s.r === 0) readPose = null;
      s.focus = id;
      s.rt = 1;
    }
    const pid = id ? asPanel(id) : null;
    let g = guide;
    if (pid === 'index' && g === 'index') g = null;
    else if (pid === 'order' && g === 'order') g = 'centre';
    else if (pid === 'centre' && g === 'centre') g = null;
    setGuide(g);
  };

  const setState = (next: StageState): void => {
    if (next !== state) {
      state = next;
      if (next === 'open') setGuide('index');
      if (next === 'closing' || next === 'closed') setGuide(null);
      events.onState(next);
    }
  };

  const tick = (now: number): void => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const moving = s.p !== s.target;
    if (moving) {
      const secs = reduceMotion ? 0.3 : s.target > s.p ? stage.card.openSeconds : stage.card.closeSeconds;
      const step = dt / secs;
      s.p = s.target > s.p ? Math.min(s.target, s.p + step) : Math.max(s.target, s.p - step);
      // the look-around offsets settle back while the camera changes angle
      const k = 1 - Math.exp(-1.6 * dt);
      s.az = lerp(s.az, 0, k);
      s.el = lerp(s.el, 0, k);
      setState(s.target > 0 ? (s.p >= 1 ? 'open' : 'opening') : s.p <= 0 ? 'closed' : 'closing');
    }
    if (poses && s.focus) {
      const goal = poses.read[s.focus];
      if (!readPose) readPose = { ...goal, tgt: goal.tgt.clone() };
      const k = reduceMotion ? 1 : 1 - Math.exp(-6 * dt);
      readPose.az = lerp(readPose.az, goal.az, k);
      readPose.el = lerp(readPose.el, goal.el, k);
      readPose.dist = lerp(readPose.dist, goal.dist, k);
      readPose.tgt.lerp(goal.tgt, k);
    }
    if (s.r !== s.rt) {
      const step = dt / (reduceMotion ? 0.2 : 0.9);
      s.r = s.rt > s.r ? Math.min(s.rt, s.r + step) : Math.max(s.rt, s.r - step);
    }
    if (!s.dragging && (Math.abs(s.vaz) > 1e-4 || Math.abs(s.vel) > 1e-4)) {
      const maxAz = toRad(CAM.maxAzimuthDeg);
      s.az = clamp(s.az + s.vaz * dt, -maxAz, maxAz);
      s.el += s.vel * dt;
      const f = Math.exp(-CAM.inertia * dt);
      s.vaz *= f;
      s.vel *= f;
    }

    card.setOpen(s.p);
    if (guide) card.pulse(now);
    placeCamera();
    renderer.render(scene, camera);

    if (s.p !== s.target || s.r !== s.rt || s.dragging || (s.rt > 0 && readPose !== null && s.focus !== null && poses !== null && Math.abs(readPose.dist - poses.read[s.focus].dist) > 1e-3) || Math.abs(s.vaz) > 1e-4 || Math.abs(s.vel) > 1e-4 || guide !== null) wake();
  };

  function wake(): void {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  // ------------------------------------------------------------------ pointer: look around, pinch, tap
  const pointers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let downAt = 0;
  let pinch = 0;
  const raycaster = new THREE.Raycaster();

  const onDown = (e: PointerEvent): void => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      moved = 0;
      downAt = performance.now();
      s.vaz = s.vel = 0;
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
    s.dragging = true;
    wake();
  };

  const onMove = (e: PointerEvent): void => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const now = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) s.zoom = clamp(s.zoom * (pinch / now), CAM.zoom[0], CAM.zoom[1]);
      pinch = now;
      moved += 20;
    } else {
      moved += Math.abs(dx) + Math.abs(dy);
      const maxAz = toRad(CAM.maxAzimuthDeg);
      s.az = clamp(s.az + dx * CAM.dragSpeed, -maxAz, maxAz);
      s.el += dy * CAM.dragSpeed;
      s.vaz = dx * CAM.dragSpeed * 60;
      s.vel = dy * CAM.dragSpeed * 60;
    }
    wake();
  };

  const onUp = (e: PointerEvent): void => {
    if (!pointers.has(e.pointerId)) return;
    const wasSingle = pointers.size === 1;
    pointers.delete(e.pointerId);
    pinch = 0;
    if (pointers.size === 0) s.dragging = false;
    if (reduceMotion) s.vaz = s.vel = 0;
    if (wasSingle && moved < 10 && performance.now() - downAt < 600) {
      const r = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const focusNow = s.rt > 0 ? s.focus : null;
      const focus: PanelId | null = focusNow === 'detail' ? 'centre' : focusNow === 'product' ? null : focusNow;
      const before = { id: card.selectedId(), n: card.orderCount() };
      const hit = card.tap(raycaster, focus);
      if (hit === 'card' && s.target === 0) api.setOpen(true);
      // plain paper: look at that panel closely, tap it again to come back
      if (hit === 'product') focusOn(focusNow === 'product' ? 'centre' : 'product');
      else if (typeof hit === 'object' && hit) {
        // middle sheet: first tap looks at it, the next ones step in a little / back out (never away)
        if (hit.paper === 'centre' && focusNow === 'centre') focusOn('detail');
        else if (hit.paper === 'centre' && focusNow === 'detail') focusOn('centre');
        else focusOn(focusNow === hit.paper ? null : hit.paper);
      }
      // the little tour: pick something -> look at it; add one -> point at the order
      if (hit === 'button') {
        events.onOrder(card.orderCount());
        if (focus === 'index' && card.selectedId() !== before.id) focusOn('centre');
        else if (focus === 'centre' && card.orderCount() > before.n) {
          // step back so the glowing order sheet is in view
          focusOn(null);
          setGuide('order');
        }
      }
      wake();
    }
    wake();
  };

  const onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    s.zoom = clamp(s.zoom * Math.exp(e.deltaY * 0.001), CAM.zoom[0], CAM.zoom[1]);
    wake();
  };

  const onLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const onRestored = (): void => wake();

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const api: World = {
    focusPanel: focusOn,
    setMenu: (menu) => {
      card.setMenu(menu);
      wake();
    },
    requestPay: () => events.onPay(card.summary()),
    clearOrder: () => {
      card.clearOrder();
      events.onOrder(0);
      wake();
    },
    setOpen(open: boolean): void {
      s.target = open ? 1 : 0;
      if (!open) {
        s.rt = 0;
        s.focus = null;
        events.onGuide(null, null);
      }
      setState(open ? 'opening' : s.p > 0 ? 'closing' : 'closed');
      wake();
    },
    dispose(): void {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
          mat.dispose();
        }
      });
      pmrem.dispose();
      renderer.dispose();
    },
  };
  return api;
}