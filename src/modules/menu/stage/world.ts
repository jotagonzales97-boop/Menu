import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { stage } from '@/config/stage';
import type { MenuData } from '@/core/menu/types';
import { clamp, easeInOut, lerp, orbitPosition, toRad } from '@/core/orbit';
import { createCard, loadCoverArt } from './card';
import type { LayerRegion, OrderSummary, PanelId } from './menuSheet';
import { paperSettings } from './paper';
import { buildProps } from './props';
import { buildRoom, d, loadTextures, onTable } from './room';

type Focus = PanelId | 'detail' | 'product';

export type StageState = 'closed' | 'opening' | 'open' | 'closing';

export interface WorldEvents {
  onState(state: StageState): void;
  /** Which panel the camera is zoomed on and which one glows as the next step. */
  onGuide(focus: PanelId | null, glow: PanelId | null): void;
  /** How many items are in the order now. */
  onOrder(count: number): void;
}

export interface World {
  setOpen(open: boolean): void;
  /** Zoom on a panel, or back to the whole card with null. */
  focusPanel(panel: PanelId | null): void;
  /** True once the real HTML layers are on the sheets: the painted preview underneath is taken away. */
  setCovered(on: boolean): void;
  /**
   * Each sheet has a layer of real HTML that lies on it as the camera sees it: lay the content out in
   * the fixed `panelBox` (CSS px, transform-origin 0 0) and apply `panelMatrix` (a CSS matrix3d).
   */
  panelBox(panel: PanelId): { w: number; h: number } | null;
  /** The CSS matrix3d that lays that box on the sheet as the camera sees it right now (call every frame while the camera moves). */
  panelMatrix(panel: PanelId): string | null;
  /** The standing page of the card shows these product pictures (image keys). */
  showProducts(keys: string[]): void;
  /** The order as it is now, and a way to change one quantity (the order drawer uses both). */
  summary(): OrderSummary;
  changeOrder(id: string, delta: number): void;
  setMenu(menu: MenuData): void;
  clearOrder(): void;
  dispose(): void;
}

const CAM = stage.camera;
const HOP = stage.camera.hop;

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
  const card = createCard(coverArt);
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
  const s = { p: 0, target: 0, r: 0, rt: 0, focus: null as Focus | null, az: 0, el: 0, zoom: 1 };
  let state: StageState = 'closed';
  let introTimer: ReturnType<typeof setTimeout> | undefined;

  interface Pose {
    az: number;
    el: number;
    dist: number;
    tgt: THREE.Vector3;
  }
  let poses: { closed: Pose; open: Pose; read: Record<Focus, Pose> } | null = null;
  /** The close-up pose eases toward the focused panel, so moving between panels is smooth. */
  let readPose: Pose | null = null;
  /** A glide from one sheet to another (null when the camera is not hopping). */
  let hop: { from: Pose; to: Focus; t: number } | null = null;

  /**
   * Finds the camera distance and target so every frame point lands inside the screen with the
   * wanted margin, for the current aspect ratio. This is what keeps the card from being cut off
   * on phones, tall windows and desktop alike.
   */
  const fitPose = (cfg: { elevationDeg: number; azimuthDeg: number; margin: number; shiftY: number; fill?: boolean; cover?: boolean; anchorBottom?: boolean }, local: THREE.Vector3[]): Pose => {
    const az = toRad(cfg.azimuthDeg);
    const el = toRad(cfg.elevationDeg);
    const pts = local.map((v) => card.root.localToWorld(v.clone()));
    const tgt = pts.reduce((acc, v) => acc.add(v), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    const probe = new THREE.PerspectiveCamera(CAM.fov, view.w / view.h, 0.01, 50);
    const tanHalf = Math.tan(toRad(CAM.fov) / 2);
    // tall phone screens are width-limited: let the card use almost the full width (height keeps its margin)
    const marginX = cfg.margin * (view.w / view.h < 0.85 && !cfg.fill && !cfg.cover ? 1.12 : 1);
    const marginY = cfg.margin;
    let dist = 1.5;
    for (let i = 0; i < 18; i++) {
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
      const fx = (maxX - minX) / 2 / marginX;
      const fy = (maxY - minY) / 2 / marginY;
      // fill: the height always fits (nothing cut top or bottom); the width may crop up to 5% so no table shows at the sides
      // cover: the sheet is bigger than the screen on both axes, so no table shows around it
      dist = clamp(dist * (cfg.cover ? Math.min(fy, fx) : cfg.fill ? Math.max(fy, fx * 0.95) : Math.max(fx, fy)), 0.25, 8);
      const right = new THREE.Vector3().setFromMatrixColumn(probe.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(probe.matrixWorld, 1);
      tgt.addScaledVector(right, ((minX + maxX) / 2) * dist * tanHalf * probe.aspect);
      // anchorBottom: the lowest point sits on the bottom edge of the screen (the footer), the slack goes above
      const lift = cfg.anchorBottom ? minY + marginY : (minY + maxY) / 2 - cfg.shiftY;
      tgt.addScaledVector(up, lift * dist * tanHalf);
    }
    return { az, el, dist, tgt };
  };

  // ------------------------------------------------------------------ HTML layers on the sheets
  interface Quad {
    tl: THREE.Vector2;
    tr: THREE.Vector2;
    br: THREE.Vector2;
    bl: THREE.Vector2;
  }
  /** Each sheet's HTML layer: a fixed box (CSS px) and the part of the sheet it covers, both decided by the pose the camera lands in, so nothing is laid out again while the camera moves. */
  const layers: Partial<Record<PanelId, { region: LayerRegion; w: number; h: number }>> = {};

  /** Where a point of the sheet falls on screen for `cam`: u across (0 = left), v from the near edge (0) to the far edge (1). */
  const sheetPoint = (cam: THREE.PerspectiveCamera, panel: PanelId): ((u: number, v: number) => THREE.Vector2) => {
    const [fl, fr, bl] = card.framePoints('read', panel);
    if (!fl || !fr || !bl) return () => new THREE.Vector2();
    return (u, v) => {
      const local = new THREE.Vector3(fl.x + (fr.x - fl.x) * u, fl.y + (bl.y - fl.y) * v, fl.z);
      const p = card.root.localToWorld(local).project(cam);
      return new THREE.Vector2(((p.x + 1) / 2) * view.w, ((1 - p.y) / 2) * view.h);
    };
  };

  const quadOf = (cam: THREE.PerspectiveCamera, panel: PanelId, r: LayerRegion): Quad => {
    const at = sheetPoint(cam, panel);
    return { tl: at(r.u0, r.v1), tr: at(r.u1, r.v1), br: at(r.u1, r.v0), bl: at(r.u0, r.v0) };
  };

  /** The part of the sheet that fits on screen for `cam`: shrinks from the edges that fall off until the four corners are visible. */
  const regionOf = (cam: THREE.PerspectiveCamera, panel: PanelId): LayerRegion => {
    const at = sheetPoint(cam, panel);
    const inside = (p: THREE.Vector2): boolean => p.x >= 0 && p.x <= view.w && p.y >= 0 && p.y <= view.h;
    let u0 = 0;
    let u1 = 1;
    let v0 = 0;
    let v1 = 1;
    for (let i = 0; i < 300; i++) {
      const nl = at(u0, v0);
      const nr = at(u1, v0);
      const fL = at(u0, v1);
      const fR = at(u1, v1);
      if (inside(nl) && inside(nr) && inside(fL) && inside(fR)) break;
      if (!inside(nl) || !inside(nr)) {
        if (nl.y > view.h || nr.y > view.h || nl.y < 0 || nr.y < 0) v0 = Math.min(v1 - 0.05, v0 + 0.01);
        else {
          u0 = Math.min(0.45, u0 + 0.01);
          u1 = Math.max(0.55, u1 - 0.01);
        }
      }
      if (!inside(fL) || !inside(fR)) {
        if (fL.y < 0 || fR.y < 0 || fL.y > view.h || fR.y > view.h) v1 = Math.max(v0 + 0.05, v1 - 0.01);
        else {
          u0 = Math.min(0.45, u0 + 0.01);
          u1 = Math.max(0.55, u1 - 0.01);
        }
      }
    }
    return { u0, u1, v0, v1 };
  };

  /** CSS matrix3d taking the box (0,0)-(w,h) onto the quad (Heckbert's unit-square homography). */
  const layerMatrix = (q: Quad, wBox: number, hBox: number): string => {
    const { tl, tr, br: brr, bl: bll } = q;
    const dx1 = tr.x - brr.x;
    const dx2 = bll.x - brr.x;
    const dx3 = tl.x - tr.x + brr.x - bll.x;
    const dy1 = tr.y - brr.y;
    const dy2 = bll.y - brr.y;
    const dy3 = tl.y - tr.y + brr.y - bll.y;
    const den = dx1 * dy2 - dy1 * dx2;
    const g = den === 0 ? 0 : (dx3 * dy2 - dy3 * dx2) / den;
    const h = den === 0 ? 0 : (dx1 * dy3 - dy1 * dx3) / den;
    const a = tr.x - tl.x + g * tr.x;
    const b = bll.x - tl.x + h * bll.x;
    const d = tr.y - tl.y + g * tr.y;
    const e = bll.y - tl.y + h * bll.y;
    const m = [a / wBox, d / wBox, 0, g / wBox, b / hBox, e / hBox, 0, h / hBox, 0, 0, 1, 0, tl.x, tl.y, 0, 1];
    return `matrix3d(${m.map((n) => n.toFixed(6)).join(',')})`;
  };

  /** Decides every sheet's box and region from the pose the camera lands in when that sheet is the focus. */
  const computeLayers = (): void => {
    if (!poses) return;
    const cam = new THREE.PerspectiveCamera(CAM.fov, view.w / view.h, 0.01, 50);
    for (const panel of ['index', 'centre', 'order'] as const) {
      const pose = poses.read[panel];
      const pos = orbitPosition([pose.tgt.x, pose.tgt.y, pose.tgt.z], pose.az, pose.el, pose.dist);
      cam.position.set(pos[0], pos[1], pos[2]);
      cam.lookAt(pose.tgt);
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();
      const [fl, fr, bl] = card.framePoints('read', panel);
      if (!fl || !fr || !bl) continue;
      const region = regionOf(cam, panel);
      const q = quadOf(cam, panel, region);
      const du = (fr.x - fl.x) * (region.u1 - region.u0);
      const dv = (bl.y - fl.y) * (region.v1 - region.v0);
      const w = Math.max(120, Math.round(q.bl.distanceTo(q.br)));
      layers[panel] = { region, w, h: Math.max(120, Math.round((w * dv) / du)) };
      card.setLayerRegion(panel, region);
    }
  };

  const refit = (): void => {
    root.updateMatrixWorld(true);
    poses = { closed: fitPose(CAM.closed, card.framePoints('closed')), open: fitPose(CAM.open, card.framePoints('open')), read: { index: fitPose(CAM.read, card.framePoints('read', 'index')), centre: fitPose(CAM.info, card.framePoints('open', 'centre')), order: fitPose(CAM.read, card.framePoints('read', 'order')), detail: fitPose(CAM.detail, card.framePoints('read', 'centre')), product: fitPose(CAM.product, card.framePoints('product')) } };
    computeLayers();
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
      // moving between sheets (the camera is already on one): hop; the first zoom after opening keeps its own blend
      if (readPose && s.focus && s.focus !== id && s.r > 0.9) hop = { from: { ...readPose, tgt: readPose.tgt.clone() }, to: id, t: 0 };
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
      clearTimeout(introTimer);
      // the card has opened by itself: after a beat the camera glides onto the index and fills the screen
      if (next === 'open') introTimer = setTimeout(() => focusOn('index'), reduceMotion ? 0 : 900);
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
      if (hop && hop.to !== s.focus) {
        // a new sheet was asked for while the camera is on (or still travelling to) another one: start a fresh hop from where it is
        hop = { from: { ...readPose, tgt: readPose.tgt.clone() }, to: s.focus, t: 0 };
      }
      if (hop) {
        // sheet to sheet: one direct, time-based glide; halfway the camera tilts down toward the table so more of the room shows, then it lands on the sheet
        hop.t = Math.min(1, hop.t + dt / (reduceMotion ? 0.2 : HOP.seconds));
        const u = easeInOut(hop.t);
        const arc = Math.sin(Math.PI * u);
        readPose.az = lerp(hop.from.az, goal.az, u);
        readPose.el = lerp(hop.from.el, goal.el, u) - toRad(HOP.dipDeg) * arc;
        readPose.dist = lerp(hop.from.dist, goal.dist, u) * (1 + HOP.pullBack * arc);
        readPose.tgt.copy(hop.from.tgt).lerp(goal.tgt, u);
        if (hop.t >= 1) hop = null;
      } else {
        const k = reduceMotion ? 1 : 1 - Math.exp(-6 * dt);
        readPose.az = lerp(readPose.az, goal.az, k);
        readPose.el = lerp(readPose.el, goal.el, k);
        readPose.dist = lerp(readPose.dist, goal.dist, k);
        readPose.tgt.lerp(goal.tgt, k);
      }
    }
    if (s.r !== s.rt) {
      const step = dt / (reduceMotion ? 0.2 : 0.9);
      s.r = s.rt > s.r ? Math.min(s.rt, s.r + step) : Math.max(s.rt, s.r - step);
    }

    card.setOpen(s.p);
    if (guide) card.pulse(now);
    placeCamera();
    renderer.render(scene, camera);

    // keep animating while the close-up pose is still travelling to its panel (distance, angles or target)
    const travelling = ((): boolean => {
      if (s.rt === 0 || !readPose || !s.focus || !poses) return false;
      const goal = poses.read[s.focus];
      return Math.abs(readPose.dist - goal.dist) > 1e-3 || Math.abs(readPose.az - goal.az) > 1e-4 || Math.abs(readPose.el - goal.el) > 1e-4 || readPose.tgt.distanceTo(goal.tgt) > 1e-3;
    })();
    if (s.p !== s.target || s.r !== s.rt || travelling || guide !== null) wake();
  };

  function wake(): void {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  // ------------------------------------------------------------------ pointer: taps only (the camera is directed, never dragged)
  let startX = 0;
  let startY = 0;
  let downAt = 0;
  const raycaster = new THREE.Raycaster();

  const onDown = (e: PointerEvent): void => {
    startX = e.clientX;
    startY = e.clientY;
    downAt = performance.now();
  };

  const onUp = (e: PointerEvent): void => {
    if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) < 10 && performance.now() - downAt < 600) {
      const r = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const focusNow = s.rt > 0 ? s.focus : null;
      const focus: PanelId | null = focusNow === 'detail' ? 'centre' : focusNow === 'product' ? null : focusNow;
      const hit = card.tap(raycaster, focus);
      if (hit === 'card' && s.target === 0) api.setOpen(true);
      // plain paper: look at that panel closely, tap it again to come back
      if (typeof hit === 'object' && hit) {
        focusOn(focusNow === hit.paper ? null : hit.paper);
      }
      wake();
    }
    wake();
  };

  const onLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const onRestored = (): void => wake();

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const api: World = {
    focusPanel: focusOn,
    setCovered(on: boolean): void {
      card.setCovered(on);
      wake();
    },
    panelBox: (panel) => {
      const l = layers[panel];
      return l ? { w: l.w, h: l.h } : null;
    },
    panelMatrix(panel) {
      const l = layers[panel];
      if (!l) return null;
      root.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      return layerMatrix(quadOf(camera, panel, l.region), l.w, l.h);
    },
    setMenu: (menu) => {
      card.setMenu(menu);
      wake();
    },
    showProducts: (keys) => {
      card.showProducts(keys);
      wake();
    },
    summary: () => card.summary(),
    changeOrder: (id, delta) => {
      card.adjust(id, delta);
      events.onOrder(card.orderCount());
      wake();
    },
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
      clearTimeout(introTimer);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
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