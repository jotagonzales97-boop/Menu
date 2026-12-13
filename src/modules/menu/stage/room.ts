import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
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
  velvetDiff: THREE.Texture;
  seatDiff: THREE.Texture;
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
  const [floorDiff, floorNor, wallDiff, wallNor, tableDiff, tableNor, mapDiff, velvetDiff, seatDiff] = await Promise.all([
    load(a.floorDiff, true),
    load(a.floorNor, false),
    load(a.wallDiff, true),
    load(a.wallNor, false),
    load(a.tableDiff, true),
    load(a.tableNor, false),
    load(a.mapDiff, true),
    load(a.velvetDiff, true),
    load(a.seatDiff, true),
  ]);
  return { floorDiff, floorNor, wallDiff, wallNor, tableDiff, tableNor, mapDiff, velvetDiff, seatDiff };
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

/** A small painted canvas used as a colour/bump map (greys only; the material colour tints it). */
function paintTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  if (c) paint(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

interface PadOptions {
  /** Squareness of the outline (2 = ellipse, large = box). */
  n: number;
  segs: readonly [number, number, number];
  /** How far the front (+x) face domes outward, and how far the foot of the front rolls forward. */
  bulge: number;
  lip: number;
  /** Tufting: cells across (x) and along (z); `puff` is the height of each cell's crown, 0 = plain pad. */
  cells?: readonly [number, number];
  puff?: number;
  /** Metres of fabric per repeat of the texture. */
  tile: number;
}

/**
 * Texture coordinates by box projection: every vertex takes the plane its face looks along (so the cloth
 * keeps its scale on all faces), in metres divided by `tile`.
 */
function projectUV(geo: THREE.BufferGeometry, tile: number): void {
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    const [u, v] = ax >= ay && ax >= az ? [pos.getZ(i), pos.getY(i)] : ay >= az ? [pos.getX(i), pos.getZ(i)] : [pos.getX(i), pos.getY(i)];
    uv.set([u / tile, v / tile], i * 2);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/**
 * A soft padded block: a subdivided box pulled into a rounded "squircle", with a domed front, a lip at the
 * foot, optional tufting (cells that crown between pinched seams) and darker vertex colours where the
 * fabric folds. Local axes: x toward the viewer (front), y up, z along the banquette.
 * Faces keep their own vertices (so the cloth can be projected per face); normals are smoothed across them.
 */
function pad(sx: number, sy: number, sz: number, o: PadOptions): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(2, 2, 2, o.segs[0], o.segs[1], o.segs[2]);
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    const k = m / Math.pow(Math.pow(Math.abs(x), o.n) + Math.pow(Math.abs(y), o.n) + Math.pow(Math.abs(z), o.n), 1 / o.n);
    x *= k;
    y *= k;
    z *= k;
    let shade = 1 - 0.22 * Math.pow(Math.abs(z), 5) - 0.2 * Math.pow(Math.max(0, -y), 2);
    if (o.cells && o.puff) {
      // crown between seams on the top face; fades out down the sides
      const fx = ((x + 1) / 2) * o.cells[0];
      const fz = ((z + 1) / 2) * o.cells[1];
      const crown = Math.pow(Math.sin(Math.PI * (fx - Math.floor(fx))) * Math.sin(Math.PI * (fz - Math.floor(fz))), 0.4);
      const top = Math.max(0, (y - 0.4) / 0.6);
      y += (o.puff / (sy / 2)) * crown * top;
      shade -= 0.24 * (1 - crown) * top;
    }
    const front = Math.max(0, x);
    x += front * (o.bulge / (sx / 2)) * (1 - z * z) * (1 - y * y * 0.8) + front * (o.lip / (sx / 2)) * Math.pow(Math.max(0, -y), 2);
    pos.setXYZ(i, (x * sx) / 2, (y * sy) / 2, (z * sz) / 2);
    col.set([shade, shade, shade], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // smooth normals: computed on a welded copy, then handed back to the per-face vertices that share a spot
  const welded = new THREE.BufferGeometry();
  welded.setAttribute('position', pos.clone());
  welded.setIndex(g.getIndex());
  const merged = mergeVertices(welded, 1e-4);
  merged.computeVertexNormals();
  const mp = merged.getAttribute('position');
  const mn = merged.getAttribute('normal');
  const key = (px: number, py: number, pz: number): string => `${Math.round(px * 1e4)}|${Math.round(py * 1e4)}|${Math.round(pz * 1e4)}`;
  const at = new Map<string, number>();
  for (let j = 0; j < mp.count; j++) at.set(key(mp.getX(j), mp.getY(j), mp.getZ(j)), j);
  const normals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const j = at.get(key(pos.getX(i), pos.getY(i), pos.getZ(i)));
    if (j !== undefined) normals.set([mn.getX(j), mn.getY(j), mn.getZ(j)], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  projectUV(g, o.tile);
  return g;
}

const padMesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(d(x, y, z));
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

function buildBanquette(root: THREE.Group, tx: Textures): void {
  const b = stage.banquette;
  const len = b.y1 - b.y0;
  const cy = (b.y0 + b.y1) / 2;
  // the cloth comes from photos of the cafe's own sofa: sage velvet and cream linen
  const fabric = (color: number, map: THREE.Texture, sheen: number, rough: number, bump: number) =>
    new THREE.MeshPhysicalMaterial({
      color,
      map,
      vertexColors: true,
      roughness: rough,
      sheen: 1,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color(sheen),
      bumpMap: map,
      bumpScale: bump,
    });
  const roll = fabric(C.velvet, tx.velvetDiff, C.velvetSheen, 0.92, 0.12);
  const cream = fabric(C.seat, tx.seatDiff, 0xffffff, 0.55, 0.5);
  cream.sheen = 0.7;
  // flat parts (no shading colours): the cream plinth and its piping
  const creamFlat = new THREE.MeshPhysicalMaterial({ color: C.seat, map: tx.seatDiff, roughness: 0.55, sheen: 0.7, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xffffff) });
  const button = plain(C.seatButton, 0.6);
  const foot = plain(C.foot, 0.3, 0.55);
  const deep = new THREE.MeshStandardMaterial({ color: C.velvetDeep, roughness: 0.95 });
  const seatDepth = b.seatX1 - b.seatX0;

  // cream plinth: a real box with soft edges, piped where the seat meets it, on short chrome feet
  const plinth = dbox(root, b.sideX - b.seatX0, len, 0.36, (b.seatX0 + b.sideX) / 2, cy, 0.23, creamFlat, 0.016);
  plinth.geometry = plinth.geometry.clone();
  projectUV(plinth.geometry, b.tile.seat);
  const piping = dbox(root, seatDepth + 0.006, len + 0.006, 0.01, (b.seatX0 + b.seatX1) / 2, cy, 0.4, creamFlat, 0.004);
  piping.geometry = piping.geometry.clone();
  projectUV(piping.geometry, b.tile.seat);
  for (const fx of [b.seatX0 + 0.07, b.sideX - 0.07]) for (const fy of [b.y0 + 0.08, b.y1 - 0.08]) {
    dcyl(root, 0.024, 0.05, fx, fy, 0.025, foot, 16);
    dcyl(root, 0.03, 0.012, fx, fy, 0.006, foot, 16);
  }

  // tufted seat cushion: square cells (as in the real one) crown between pinched seams, a button at every crossing
  const cols = 3;
  const rows = Math.round(len / (seatDepth / cols));
  const th = b.seatTop - 0.4;
  const seat = padMesh(root, pad(seatDepth + 0.004, th, len - 0.004, { n: 8, segs: [cols * 6, 3, rows * 6], bulge: 0, lip: 0, cells: [cols, rows], puff: 0.016, tile: b.tile.seat }), cream, (b.seatX0 + b.seatX1) / 2, cy, 0.4 + th / 2);
  seat.rotation.y = Math.PI;
  for (let i = 1; i < cols; i++) {
    for (let j = 1; j < rows; j++) {
      const bm = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 6), button);
      bm.scale.y = 0.5;
      bm.position.copy(d(b.seatX0 + (seatDepth * i) / cols, b.y0 + 0.005 + ((len - 0.01) * j) / rows, b.seatTop - 0.003));
      root.add(bm);
    }
  }

  // back: a dark core, then fat padded cushions side by side (touching, creased between), leaning back a little
  const backH = b.backTop - b.seatTop;
  const bx = (b.seatX1 + b.sideX) / 2;
  const bd = b.sideX - b.seatX1;
  dbox(root, bd * 0.7, len - 0.01, backH * 0.9, bx + 0.02, cy, b.seatTop + backH * 0.45, deep, 0.03);
  const rw = len / b.rolls;
  const rh = backH + 0.03;
  const cushion = pad(bd, rh, rw + 0.012, { n: 7, segs: [10, 18, 10], bulge: 0.04, lip: 0.05, tile: b.tile.velvet });
  for (let i = 0; i < b.rolls; i++) {
    const m = padMesh(root, cushion, roll, bx, b.y0 + rw * (i + 0.5), b.seatTop + rh / 2 - 0.02);
    m.rotation.z = b.lean;
  }
  // the two end faces of the module: a flat padded panel leaning like the back
  const endPad = pad(bd + 0.02, rh, 0.06, { n: 4, segs: [6, 12, 2], bulge: 0, lip: 0, tile: b.tile.velvet });
  for (const ey of [b.y0 - 0.02, b.y1 + 0.02]) {
    padMesh(root, endPad, roll, bx, ey, b.seatTop + rh / 2 - 0.02).rotation.z = b.lean;
  }
}

/** Behind the banquette: a second banquette with its small table, and the window seat under the arched window. */
function buildBehind(root: THREE.Group, tx: Textures): void {
  const B = stage.behind;
  const far = new THREE.Group();
  far.position.x = -B.sofaDx;
  buildBanquette(far, tx);
  root.add(far);

  const wood = surface(tx.tableDiff, tx.tableNor, 0.6, 0.6, stage.tile.table, C.tableTint, { rough: 0.38, normal: 0.5, clearcoat: 0.7 });
  const black = plain(C.black, 0.38);
  const t = B.table;
  dcyl(root, t.r, 0.03, t.x, t.y, t.h - 0.015, wood, 40);
  dcyl(root, 0.03, t.h - 0.03, t.x, t.y, (t.h - 0.03) / 2, black, 12);
  dcyl(root, 0.2, 0.015, t.x, t.y, 0.0075, black, 24);

  // window seat
  const ws = B.seat;
  const w = B.window;
  const cream = new THREE.MeshStandardMaterial({ color: C.seat, roughness: 0.6 });
  dbox(root, ws.depth, ws.y1 - ws.y0, ws.h, ws.x, (ws.y0 + ws.y1) / 2, ws.h / 2, cream, 0.03);
  for (const p of B.pillows) {
    const m = dbox(root, 0.1, 0.28, 0.28, R.xMax - 0.1, p.y, ws.h + 0.15, new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.85 }), 0.05);
    m.rotation.z = -0.15;
  }

  // arched window on the end wall: bright outside (sky and trees), white frame and bars
  const H = w.z1 - w.z0;
  const shape = new THREE.Shape();
  shape.moveTo(-w.w / 2, 0);
  shape.lineTo(w.w / 2, 0);
  shape.lineTo(w.w / 2, H - w.w / 2);
  shape.absarc(0, H - w.w / 2, w.w / 2, 0, Math.PI, false);
  shape.closePath();
  const sky = paintTexture(8, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, C.windowSky);
    g.addColorStop(0.55, C.windowSky);
    g.addColorStop(0.75, C.windowTree);
    g.addColorStop(1, C.windowTreeDeep);
    c.fillStyle = g;
    c.fillRect(0, 0, 8, 128);
  });
  sky.repeat.set(1 / w.w, 1 / H);
  sky.offset.set(0.5, 0);
  const holder = new THREE.Group();
  holder.rotation.y = Math.PI / 2;
  holder.position.copy(d(R.xMax - 0.005, w.y, w.z0));
  holder.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), new THREE.MeshBasicMaterial({ map: sky })));
  const ring = new THREE.Mesh(new THREE.RingGeometry(w.w / 2 - w.bar, w.w / 2, 32, 1, 0, Math.PI), plain(C.windowFrame, 0.6));
  ring.position.set(0, H - w.w / 2, 0.004);
  holder.add(ring);
  root.add(holder);
  const frame = plain(C.windowFrame, 0.6);
  const bar = (sy: number, sz: number, y: number, z: number) => dbox(root, 0.03, sy, sz, R.xMax - 0.015, y, z, frame);
  const straight = H - w.w / 2;
  bar(w.bar, straight, w.y - w.w / 2 + w.bar / 2, w.z0 + straight / 2);
  bar(w.bar, straight, w.y + w.w / 2 - w.bar / 2, w.z0 + straight / 2);
  for (const k of [-1 / 6, 1 / 6]) bar(w.bar * 0.7, H - w.bar, w.y + k * w.w, w.z0 + (H - w.bar) / 2);
  for (const k of [0.03, 0.3, 0.52, 0.74, 0.97]) bar(w.w, w.bar * 0.7, w.y, w.z0 + k * straight);
  // an open shutter leaning on the right side, white pilasters framing the alcove and a lintel beam
  const shutter = dbox(root, 0.025, 0.42, straight * 0.95, R.xMax - 0.07, w.y + w.w / 2 + 0.2, w.z0 + straight / 2, frame, 0.004);
  shutter.rotation.x = 0.0;
  for (const py of B.pilasters) dbox(root, 0.07, 0.14, R.height, R.xMax - 0.035, py, R.height / 2, plain(C.pilaster, 0.85));
  dbox(root, 0.1, B.pilasters[1]! - B.pilasters[0]! + 0.14, 0.18, R.xMax - 0.05, (B.pilasters[0]! + B.pilasters[1]!) / 2, R.height - 0.09, plain(C.pilaster, 0.85));

  // lit round sign: brown ring, warm cream face, brand in green, "Cafe" in script
  const sg = B.sign;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const c = cv.getContext('2d');
  if (c) {
    c.fillStyle = C.signRing;
    c.beginPath();
    c.arc(256, 256, 250, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = C.signFace;
    c.beginPath();
    c.arc(256, 256, 226, 0, Math.PI * 2);
    c.fill();
    c.textAlign = 'center';
    c.fillStyle = C.signBrand;
    c.font = `700 74px ${stage.paper.fontSans}`;
    c.fillText(S.stage.sign.brand, 256, 150);
    c.strokeStyle = C.signBrand;
    c.lineWidth = 9;
    for (const cx of [212, 300]) {
      c.beginPath();
      c.moveTo(cx - 44, 190);
      c.lineTo(cx + 44, 190);
      c.lineTo(cx + 32, 262);
      c.quadraticCurveTo(cx, 284, cx - 32, 262);
      c.closePath();
      c.stroke();
    }
    c.fillStyle = C.signScript;
    c.font = `italic 700 108px ${stage.paper.fontScript}`;
    c.fillText(S.stage.sign.script, 256, 395);
  }
  const signTex = new THREE.CanvasTexture(cv);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = 8;
  const sign = new THREE.Mesh(new THREE.CircleGeometry(sg.r, 48), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
  sign.rotation.y = Math.PI / 2;
  sign.position.copy(d(R.xMax - 0.012, sg.y, sg.z));
  root.add(sign);

  // menu board: a black ledge and a line of dark capitals for every drink
  const lines = S.stage.menuBoard;
  const bd = B.board;
  const mc = document.createElement('canvas');
  mc.width = 512;
  mc.height = 640;
  const m2 = mc.getContext('2d');
  if (m2) {
    m2.fillStyle = C.boardInk;
    m2.strokeStyle = C.boardInk;
    m2.textAlign = 'left';
    m2.font = `600 36px ${stage.paper.fontSans}`;
    const step = 640 / lines.length;
    lines.forEach((t, i) => {
      m2.fillText(t, 40, step * (i + 0.72));
      m2.fillRect(20, step * (i + 0.86), 480, 7);
    });
  }
  const boardTex = new THREE.CanvasTexture(mc);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(bd.w, bd.h), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true, depthWrite: false }));
  board.rotation.y = Math.PI / 2;
  board.position.copy(d(R.xMax - 0.01, bd.y, bd.z));
  root.add(board);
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
  for (const l of stage.behind.bells) {
    const bell = new THREE.Mesh(
      new THREE.LatheGeometry([[0.17, 0], [0.165, 0.04], [0.13, 0.15], [0.085, 0.25], [0.045, 0.31], [0.03, 0.33]].map(([x, y]) => new THREE.Vector2(x, y)), 36),
      new THREE.MeshStandardMaterial({ map: weave, color: C.bell, emissive: l.glow ? C.bellGlow : 0x000000, emissiveIntensity: l.glow ? 0.9 : 0, roughness: 0.95, side: THREE.DoubleSide }),
    );
    bell.scale.setScalar(l.scale);
    bell.position.copy(d(...l.pos));
    root.add(bell);
    const h = R.height - l.pos[2] - 0.33 * l.scale;
    dcyl(root, 0.0018, h, l.pos[0], l.pos[1], l.pos[2] + 0.33 * l.scale + h / 2, plain(C.wire, 0.5), 8);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), glow(C.bulb));
    bulb.position.copy(d(l.pos[0], l.pos[1], l.pos[2] + 0.07 * l.scale));
    root.add(bulb);
  }
  const light = new THREE.PointLight(C.lampLight, stage.light.lamp.intensity, stage.light.lamp.distance, stage.light.lamp.decay);
  light.position.copy(d(lx, ly, lz - 0.02));
  root.add(light);
  return { light };
}

export function buildRoom(root: THREE.Group, tx: Textures): Lamp {
  buildShell(root, tx);
  buildPillars(root);
  buildBanquette(root, tx);
  buildBehind(root, tx);
  buildTable(root, tx);
  buildShelf(root);
  buildMap(root, tx);
  buildWallText(root);
  return buildLamp(root);
}
