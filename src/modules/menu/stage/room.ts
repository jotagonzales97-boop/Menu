import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assets } from '@/config/assets';
import { stage, type Tint } from '@/config/stage';
import { S } from '@/config/strings';
import { worldMap } from '@/config/worldMap';
import { rng } from './paper';

/** Design coordinates (Blender, z up, wall at y = 0) -> three.js (y up). The Blender world is mirrored in x. */
export const d = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(-x, z, -y);

const C = stage.color;
const R = stage.room;

export interface Textures {
  floorDiff: THREE.Texture;
  floorNor: THREE.Texture;
  wallDiff: THREE.Texture;
  wallNor: THREE.Texture;
  tableDiff: THREE.Texture;
  tableNor: THREE.Texture;
  mapDiff: THREE.Texture;
  backrest: THREE.Texture;
  backdrop: THREE.Texture;
}

export async function loadTextures(anisotropy: number): Promise<Textures> {
  const loader = new THREE.TextureLoader();
  const a = assets.stage;
  const load = async (url: string, srgb: boolean): Promise<THREE.Texture> => {
    const t = await loader.loadAsync(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    return t;
  };
  const [floorDiff, floorNor, wallDiff, wallNor, tableDiff, tableNor, mapDiff, backrest, backdrop] = await Promise.all([
    load(a.floorDiff, true),
    load(a.floorNor, false),
    load(a.wallDiff, true),
    load(a.wallNor, false),
    load(a.tableDiff, true),
    load(a.tableNor, false),
    load(a.mapDiff, true),
    load(a.backrest, true),
    load(a.backdrop, true),
  ]);
  return { floorDiff, floorNor, wallDiff, wallNor, tableDiff, tableNor, mapDiff, backrest, backdrop };
}

/** A tiled copy of a texture: `size` metres per repeat over a surface of `w` x `h` metres. */
function tiled(t: THREE.Texture, w: number, h: number, size: number, rotate = 0, offset = 0): THREE.Texture {
  const c = t.clone();
  c.needsUpdate = true;
  c.repeat.set(w / size, h / size);
  c.offset.set(offset, offset * 2.3);
  c.rotation = rotate;
  return c;
}

function surface(
  diff: THREE.Texture,
  nor: THREE.Texture | null,
  w: number,
  h: number,
  size: number,
  tint: Tint,
  o: { rough?: number; normal?: number; clearcoat?: number; side?: THREE.Side } = {},
): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    map: tiled(diff, w, h, size),
    roughness: o.rough ?? 0.8,
    metalness: 0,
    side: o.side ?? THREE.FrontSide,
  });
  if (nor) {
    m.normalMap = tiled(nor, w, h, size);
    m.normalScale.setScalar(o.normal ?? 0.8);
  }
  if (o.clearcoat) {
    m.clearcoat = o.clearcoat;
    m.clearcoatRoughness = 0.2;
  }
  m.color.setRGB(tint[0], tint[1], tint[2]);
  return m;
}

const plain = (color: number, rough = 0.5, metal = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

const glow = (color: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color });

/** A box given in design axes (sx along x, sy along y, sz up), centred at design (x, y, z). */
export function dbox(parent: THREE.Object3D, sx: number, sy: number, sz: number, x: number, y: number, z: number, mat: THREE.Material, radius = 0): THREE.Mesh {
  const geo = radius > 0 ? new RoundedBoxGeometry(sx, sz, sy, 4, Math.min(radius, sx / 2.01, sy / 2.01, sz / 2.01)) : new THREE.BoxGeometry(sx, sz, sy);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(d(x, y, z));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function dcyl(parent: THREE.Object3D, r: number, h: number, x: number, y: number, z: number, mat: THREE.Material, seg = 32): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.position.copy(d(x, y, z));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Position of a point on the table top: f across the width (0 = banquette edge), t along the length. */
export const onTable = (f: number, t: number): { x: number; y: number } => ({
  x: stage.table.x1 - f * stage.table.width,
  y: stage.table.y0 + t * stage.table.length,
});

// ---------------------------------------------------------------------------- room shell

function buildShell(root: THREE.Group, tx: Textures): void {
  const w = R.xMax - R.xMin;
  const l = R.yMax - R.yMin;
  const cx = -(R.xMin + R.xMax) / 2;
  const cz = -(R.yMin + R.yMax) / 2;
  const wall = (pw: number, ph: number) => surface(tx.wallDiff, tx.wallNor, pw, ph, stage.tile.wall, C.wallTint, { rough: 0.9, normal: 0.45 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, l), surface(tx.floorDiff, tx.floorNor, w, l, stage.tile.floor, C.floorTint, { rough: 0.5, normal: 0.8, clearcoat: 0.25 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, l), surface(tx.wallDiff, null, w, l, stage.tile.wall, C.ceilingTint, { rough: 0.95 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(cx, R.height, cz);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, R.height), wall(w, R.height));
  back.rotation.y = Math.PI;
  back.position.set(cx, R.height / 2, 0);
  back.receiveShadow = true;

  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, R.height), wall(w, R.height));
  front.position.set(cx, R.height / 2, -R.yMax);

  const end = new THREE.Mesh(new THREE.PlaneGeometry(l, R.height), wall(l, R.height));
  end.rotation.y = Math.PI / 2;
  end.position.set(-R.xMax, R.height / 2, cz);
  end.receiveShadow = true;

  const side = new THREE.Mesh(new THREE.PlaneGeometry(l, R.height), wall(l, R.height));
  side.rotation.y = -Math.PI / 2;
  side.position.set(-R.xMin, R.height / 2, cz);

  root.add(floor, ceiling, back, front, end, side);
  dbox(root, 4.5, 0.75, 0.34, 0.3, 0.38, R.height - 0.17, plain(C.beam, 0.9));
}

function buildPillars(root: THREE.Group): void {
  const mk = (p: { x0: number; x1: number; led: number; ledWidth: number; depth: number }, frame: number, led: number, ribs: readonly number[]) => {
    const w = p.x1 - p.x0;
    dbox(root, w, p.depth, R.height, (p.x0 + p.x1) / 2, p.depth / 2, R.height / 2, plain(frame, 0.35), 0.004);
    dbox(root, w * 0.62, 0.006, R.height - 0.06, (p.x0 + p.x1) / 2, p.depth + 0.002, R.height / 2, plain(C.black, 0.4));
    dbox(root, p.ledWidth, 0.004, R.height - 0.12, p.led, p.depth + 0.008, R.height / 2, glow(led));
    ribs.forEach((fx, i) => {
      const h = R.height - [0.05, 0.085, 0.05, 0.075, 0.05][i % 5]!;
      dbox(root, 0.011, 0.04, h, p.x0 + fx * w, p.depth + 0.02, h / 2, plain(frame, 0.35));
    });
  };
  mk(stage.pillars.left, C.black, C.ledWarm, [0.06, 0.22, 0.38, 0.62, 0.96]);
  mk(stage.pillars.right, C.pillarGreen, C.ledGreen, [0.08, 0.92]);
  const L = stage.light.led;
  const led = new THREE.PointLight(C.ledLight, L.intensity, L.distance, L.decay);
  led.position.copy(d(...L.pos));
  root.add(led);
}

// ---------------------------------------------------------------------------- furniture

/**
 * The banquette is only its backrest: a cut-out photo of the cafe's own sofa (seven upholstered channels), hung
 * where the back stands and leaning away from the table like the real one. The seat is not drawn. The photo
 * keeps its own light, so a light that is mostly self-lit shows the cloth as photographed, with just a little
 * of the room's light and shadow on top.
 */
function buildBanquette(root: THREE.Group, tx: Textures): void {
  const b = stage.banquette;
  const mat = new THREE.MeshStandardMaterial({
    map: tx.backrest,
    emissive: 0xffffff,
    emissiveMap: tx.backrest,
    emissiveIntensity: b.selfLit,
    roughness: 0.95,
    metalness: 0,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(b.y1 - b.y0, b.height), mat);
  panel.rotation.y = Math.PI / 2; // its width runs along the banquette and it faces the table
  panel.position.y = b.height / 2;
  panel.castShadow = true;
  // the pivot sits at the foot of the back so the lean tilts the top away from the table
  const pivot = new THREE.Group();
  pivot.position.copy(d(b.backX, (b.y0 + b.y1) / 2, b.footZ));
  pivot.rotation.z = b.lean;
  pivot.add(panel);
  root.add(pivot);
}

/**
 * What is behind the banquette is the cafe itself: a photo of the far wall (arched window, round sign,
 * menu board, the other banquette, pendant lamps) hung on the end wall, unlit so it keeps its own light.
 */
function buildBackdrop(root: THREE.Group, tx: Textures): void {
  const B = stage.backdrop;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(B.width, B.height), new THREE.MeshBasicMaterial({ map: tx.backdrop, toneMapped: false }));
  m.rotation.y = Math.PI / 2;
  m.position.copy(d(R.xMax - 0.004, B.y, B.height / 2));
  root.add(m);
}

function buildTable(root: THREE.Group, tx: Textures): void {
  const t = stage.table;
  const top = R.tableTop;
  // top view in (u, v) = (three x, design y): square wall end (v0), rounded aisle end (v1)
  const u0 = -t.x1;
  const u1 = u0 + t.width;
  const v0 = t.y0;
  const v1 = t.y0 + t.length;
  const r = t.corner;
  const bevel = 0.004;
  const shape = new THREE.Shape();
  shape.moveTo(u0, v0);
  shape.lineTo(u1, v0);
  shape.lineTo(u1, v1 - r);
  shape.absarc(u1 - r, v1 - r, r, 0, Math.PI / 2, false);
  shape.lineTo(u0 + r, v1);
  shape.absarc(u0 + r, v1 - r, r, Math.PI / 2, Math.PI, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t.thick - bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 20 });
  const wood = surface(tx.tableDiff, tx.tableNor, 1, 1, stage.tile.table, C.tableTint, { rough: 0.38, normal: 0.5, clearcoat: 0.7 });
  const slab = new THREE.Mesh(geo, wood);
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = top - t.thick;
  slab.castShadow = true;
  slab.receiveShadow = true;
  root.add(slab);

  // black pedestal: one flat post on a cross-shaped foot
  const cx = t.x1 - t.width / 2;
  const cy = t.y0 + t.length * 0.5;
  const black = plain(C.black, 0.38);
  dbox(root, 0.07, 0.05, top - t.thick, cx, cy, (top - t.thick) / 2, black, 0.004);
  dbox(root, 0.22, 0.2, 0.012, cx, cy, top - t.thick - 0.006, black, 0.004);
  dbox(root, 0.5, 0.05, 0.02, cx, cy, 0.01, black, 0.006);
  dbox(root, 0.05, 0.5, 0.02, cx, cy, 0.01, black, 0.006);
}

function buildShelf(root: THREE.Group): void {
  const s = stage.shelf;
  dbox(root, 0.47, 0.26, 0.03, s.pos[0], s.pos[1], s.top - 0.015, plain(C.shelf, 0.5), 0.004);
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.04, 0.012], [0.044, 0.05], [0.041, 0.056], [0.038, 0.05], [0.03, 0.012], [0, 0.01]].map(([x, y]) => new THREE.Vector2(x, y)), 28),
    plain(C.cup, 0.25),
  );
  cup.position.copy(d(s.cup[0], s.cup[1], s.top));
  cup.castShadow = true;
  const saucer = dcyl(root, 0.075, 0.008, s.cup[0], s.cup[1], s.top + 0.004, plain(C.cup, 0.25), 40);
  saucer.castShadow = true;
  root.add(cup);
}

// ---------------------------------------------------------------------------- wall: map, calligraphy, lamp

function buildMap(root: THREE.Group, tx: Textures): void {
  const m = stage.map;
  const scale = m.width / ((350 * Math.PI) / 180);
  const offX = ((m.centerLon * Math.PI) / 180) * scale;
  const miller = (lon: number, lat: number): [number, number] => {
    const la = (Math.max(Math.min(lat, 85), -85) * Math.PI) / 180;
    return [((lon * Math.PI) / 180) * scale - offX, 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * la)) * scale];
  };
  const woods = [0, 1, 2, 3, 4].map((j) => {
    const mat = surface(tx.mapDiff, null, 1, 1, stage.tile.map, [C.mapWoodTint[0] + 0.03 * (j % 3), C.mapWoodTint[1], C.mapWoodTint[2]], { rough: 0.45, clearcoat: 0.25 });
    (mat.map as THREE.Texture).rotation = j * 0.7;
    (mat.map as THREE.Texture).offset.set(0.13 * j, 0.31 * j);
    return mat;
  });
  const pos = d(m.center[0], m.center[1], m.center[2]);
  const r = rng(7);
  const group = new THREE.Group();
  Object.values(worldMap).forEach((pts, i) => {
    const shape = new THREE.Shape(pts.map(([lo, la]) => new THREE.Vector2(...miller(lo, la))));
    const big = pts.length > 30;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: big ? m.thickness : m.thickness * 0.75, bevelEnabled: false });
    geo.rotateY(Math.PI); // x mirrored (east to the viewer's right), extrusion toward the room
    const mesh = new THREE.Mesh(geo, woods[i % woods.length]);
    mesh.position.z = -(0.001 + r() * 0.006);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  group.position.copy(pos);
  root.add(group);
}

function buildWallText(root: THREE.Group): void {
  const wt = stage.wallText;
  const lines = S.stage.wallText;
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return;
  const family = stage.paper.fontScript;
  probe.font = `${wt.fontPx}px ${family}`;
  const widest = Math.max(...lines.map((s) => probe.measureText(s).width), 1);
  const canvasW = 2048;
  const px = (wt.fontPx * (canvasW - 40)) / widest;
  const lineH = px * 1.05;
  const canvasH = Math.ceil(lineH * lines.length + px * 0.5);
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.fillStyle = C.wallText;
  c.font = `${px}px ${family}`;
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  lines.forEach((s, i) => c.fillText(s, canvasW - 20, px * 0.9 + i * lineH));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const planeH = (wt.width * canvasH) / canvasW;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(wt.width, planeH),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, depthWrite: false }),
  );
  mesh.rotation.y = Math.PI;
  mesh.position.copy(d(wt.center[0], wt.center[1], wt.center[2]));
  root.add(mesh);
}

export interface Lamp {
  light: THREE.PointLight;
}

function buildLamp(root: THREE.Group): Lamp {
  const [lx, ly, lz] = stage.lamp.pos;
  const prof = [[0.215, 0], [0.217, 0.03], [0.207, 0.07], [0.185, 0.12], [0.152, 0.17], [0.115, 0.22], [0.078, 0.265], [0.042, 0.3], [0.015, 0.318], [0, 0.324]];
  // woven look: fine crossed strands painted once
  const wv = document.createElement('canvas');
  wv.width = wv.height = 64;
  const w = wv.getContext('2d');
  const weave = new THREE.CanvasTexture(wv);
  if (w) {
    w.fillStyle = C.weaveBase;
    w.fillRect(0, 0, 64, 64);
    w.strokeStyle = C.weaveStrand;
    w.lineWidth = 2;
    for (let i = 0; i < 64; i += 8) {
      w.beginPath();
      w.moveTo(i, 0);
      w.lineTo(i, 64);
      w.moveTo(0, i);
      w.lineTo(64, i);
      w.stroke();
    }
    weave.needsUpdate = true;
  }
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(18, 5);
  weave.colorSpace = THREE.SRGBColorSpace;
  const shell = new THREE.Mesh(
    new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 48),
    new THREE.MeshStandardMaterial({
      map: weave,
      color: new THREE.Color().setRGB(C.lampTint[0], C.lampTint[1], C.lampTint[2]),
      emissive: C.lampGlow,
      emissiveIntensity: 0.7,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  );
  shell.position.copy(d(lx, ly, lz));
  root.add(shell);
  const wireH = R.height - lz - 0.32;
  dcyl(root, 0.0018, wireH, lx, ly, lz + 0.32 + wireH / 2, plain(C.wire, 0.5), 8);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), glow(C.bulb));
  bulb.position.copy(d(lx, ly, lz + 0.08));
  root.add(bulb);
  const light = new THREE.PointLight(C.lampLight, stage.light.lamp.intensity, stage.light.lamp.distance, stage.light.lamp.decay);
  light.position.copy(d(lx, ly, lz - 0.02));
  root.add(light);
  return { light };
}

export function buildRoom(root: THREE.Group, tx: Textures): Lamp {
  buildShell(root, tx);
  buildPillars(root);
  buildBanquette(root, tx);
  buildBackdrop(root, tx);
  buildTable(root, tx);
  buildShelf(root);
  buildMap(root, tx);
  buildWallText(root);
  return buildLamp(root);
}
