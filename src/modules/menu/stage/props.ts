import * as THREE from 'three';
import { stage } from '@/config/stage';
import { rng } from './paper';
import { d, dbox, dcyl, onTable } from './room';

const C = stage.color;
const TZ = stage.room.tableTop;

const lathe = (pts: readonly (readonly [number, number])[], mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 32), mat);
  m.position.copy(d(x, y, z));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

const std = (color: number, rough = 0.5, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

/** Glass salt shaker full of salt, with a chrome cap. */
function salt(root: THREE.Group): void {
  const p = onTable(stage.props.salt.f, stage.props.salt.t);
  const glass = new THREE.MeshPhysicalMaterial({ color: C.glass, roughness: 0.05, transparent: true, opacity: 0.38, clearcoat: 1 });
  root.add(
    lathe([[0, 0], [0.0205, 0], [0.0235, 0.004], [0.0248, 0.012], [0.0248, 0.056], [0.0232, 0.0625], [0.0215, 0.066], [0.0188, 0.066], [0.0195, 0.0615], [0.0215, 0.0565], [0.0215, 0.0125], [0.0185, 0.0065], [0, 0.0065]], glass, p.x, p.y, TZ),
    lathe([[0, 0.0065], [0.0187, 0.0065], [0.0204, 0.0125], [0.0204, 0.0485], [0.0135, 0.0525], [0.006, 0.0518], [0, 0.0538]], std(C.salt, 0.9), p.x, p.y, TZ),
    lathe([[0, 0.0762], [0.0185, 0.0762], [0.0232, 0.0748], [0.0254, 0.0715], [0.0258, 0.059], [0.0252, 0.0575], [0.0232, 0.0575], [0.0232, 0.0602], [0.0222, 0.0655], [0.0215, 0.0662], [0, 0.0662]], std(C.chrome, 0.18, 1), p.x, p.y, TZ),
  );
}

/** Bamboo-palm look: black pot, slender arching canes with narrow drooping leaflets. */
function plant(root: THREE.Group): void {
  const p = onTable(stage.props.plant.f, stage.props.plant.t);
  root.add(
    lathe([[0, 0], [0.037, 0], [0.0395, 0.004], [0.0495, 0.085], [0.0515, 0.0895], [0.0515, 0.09], [0.0495, 0.09], [0.0478, 0.0885], [0.0465, 0.084], [0.036, 0.008], [0, 0.006]], std(C.pot, 0.4), p.x, p.y, TZ),
  );
  dcyl(root, 0.0455, 0.008, p.x, p.y, TZ + 0.074, std(C.soil, 1), 24);

  const r = rng(5);
  const base = new THREE.Vector3();
  const cane = (t: number, hdir: THREE.Vector3, lc: number, lean: number, arch: number): THREE.Vector3 =>
    base
      .clone()
      .addScaledVector(hdir, lc * (lean * t + arch * t * t))
      .add(new THREE.Vector3(0, lc * t * (1 - 0.18 * t), 0));

  const pos: number[] = [];
  const idx: number[] = [];
  const stems: THREE.BufferGeometry[] = [];
  const leaflet = (from: THREE.Vector3, dir: THREE.Vector3, len: number, wid: number, droop: number) => {
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const rows = 5;
    const start = pos.length / 3;
    for (let s = 0; s <= rows; s++) {
      const t = s / rows;
      const c = from.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, -droop * len * t * t, 0));
      const ww = wid * Math.pow(Math.sin(Math.PI * Math.min(0.06 + t * 0.94, 1)), 0.6);
      const a = c.clone().addScaledVector(side, -ww);
      const b = c.clone().addScaledVector(side, ww);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    for (let s = 0; s < rows; s++) {
      const i = start + s * 2;
      idx.push(i, i + 1, i + 3, i, i + 3, i + 2);
    }
  };

  const canes = 11;
  for (let i = 0; i < canes; i++) {
    const th = (2 * Math.PI * i) / canes + (r() - 0.5) * 0.6;
    const hdir = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
    const lc = 0.2 + r() * 0.1;
    const lean = 0.05 + r() * 0.25;
    const arch = 0.03 + r() * 0.17;
    const r0 = r() * 0.014;
    base.set(r0 * Math.cos(th), 0, r0 * Math.sin(th));
    const pts = Array.from({ length: 9 }, (_, k) => cane(k / 8, hdir, lc, lean, arch));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.0016, 4);
    stems.push(tube);
    const nl = 6 + Math.floor(r() * 4);
    for (let k = 0; k < nl; k++) {
      const t = Math.min(0.28 + (0.72 * (k + r() * 0.4)) / nl, 0.97);
      const dv = cane(Math.min(t + 0.02, 1), hdir, lc, lean, arch).sub(cane(Math.max(t - 0.02, 0), hdir, lc, lean, arch)).normalize();
      const sd = new THREE.Vector3().crossVectors(dv, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(k % 2 ? 1 : -1);
      const ang = ((32 + r() * 23) * Math.PI) / 180;
      const dl = dv.clone().multiplyScalar(Math.cos(ang)).addScaledVector(sd, Math.sin(ang)).normalize();
      leaflet(cane(t, hdir, lc, lean, arch), dl, (0.06 + r() * 0.035) * (1 - 0.3 * t), 0.005 + r() * 0.003, 0.25 + r() * 0.25);
    }
    leaflet(cane(1, hdir, lc, lean, arch), cane(1, hdir, lc, lean, arch).sub(cane(0.96, hdir, lc, lean, arch)).normalize(), 0.07, 0.006, 0.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const leaves = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: C.leaf, roughness: 0.5, side: THREE.DoubleSide }));
  leaves.castShadow = true;
  // everything above is in plant-local axes (origin on the soil, y up)
  const holder = new THREE.Group();
  holder.position.copy(d(p.x, p.y, TZ + 0.077));
  holder.add(leaves);
  const caneMat = std(C.cane, 0.6);
  for (const geo of stems) holder.add(new THREE.Mesh(geo, caneMat));
  root.add(holder);
}

/** Black metal tray with a standing stack of paper napkins. */
function napkins(root: THREE.Group): void {
  const p = onTable(stage.props.napkins.f, stage.props.napkins.t);
  const HW = 0.092;
  const HL = 0.172;
  const black = std(C.black, 0.38);
  dbox(root, HW, HL, 0.005, p.x, p.y, TZ + 0.0025, black, 0.0015);
  for (const s of [-1, 1]) dbox(root, HW, 0.003, 0.05, p.x, p.y + s * (HL / 2 - 0.0015), TZ + 0.0275, black, 0.0012);
  dbox(root, 0.003, HL, 0.02, p.x - HW / 2 + 0.0015, p.y, TZ + 0.012, black, 0.001);
  const r = rng(9);
  const n = 15;
  const span = HL - 0.012;
  const pitch = span / n;
  const paper = std(C.napkin, 0.9);
  for (let i = 0; i < n; i++) {
    let hgt = 0.058 + (r() - 0.5) * 0.02;
    let lean = ((r() - 0.5) * 7 * Math.PI) / 180;
    if (i === n - 5 || i === 4) {
      hgt += 0.012;
      lean = ((r() > 0.5 ? 1 : -1) * 12 * Math.PI) / 180;
    }
    const m = dbox(root, HW - 0.014, pitch - 0.0012, hgt, p.x + (r() - 0.5) * 0.006, p.y - span / 2 + pitch * (i + 0.5), TZ + 0.005 + hgt / 2, paper, 0.0012);
    m.rotation.z = lean;
  }
}

export function buildProps(root: THREE.Group): void {
  salt(root);
  plant(root);
  napkins(root);
}
