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

/** Sugar jar: matte black tapered ceramic, round bamboo lid with a notch, steel spoon leaning out. */
function jar(root: THREE.Group): void {
  const p = onTable(stage.props.salt.f, stage.props.salt.t);
  const ceramic = new THREE.MeshPhysicalMaterial({ color: C.jar, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const bamboo = std(C.lid, 0.6);
  const steel = std(C.spoon, 0.22, 1);
  const h = 0.07;
  root.add(
    lathe([[0, 0.002], [0.027, 0.002], [0.033, 0.008], [0.0365, 0.016], [0.0345, h - 0.004], [0.0335, h], [0, h]], ceramic, p.x, p.y, TZ),
    lathe([[0, h], [0.0355, h], [0.0358, h + 0.002], [0.0358, h + 0.0075], [0.0345, h + 0.0085], [0, h + 0.0085]], bamboo, p.x, p.y, TZ),
  );
  // spoon: a thin steel rod rising out of the notch to a looped end
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.07, 6), steel);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0012, 6, 16), steel);
  const spoon = new THREE.Group();
  rod.position.y = 0.035;
  loop.position.y = 0.0775;
  spoon.add(rod, loop);
  spoon.position.copy(d(p.x, p.y - 0.02, TZ + h + 0.004));
  spoon.rotation.set(0.5, 0, 0.12); // leans toward the aisle side and the right
  spoon.traverse((o) => (o.castShadow = true));
  root.add(spoon);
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
  const col: number[] = [];
  const dark = new THREE.Color(C.leaf);
  const tip = new THREE.Color(C.leafTip);
  const tmp = new THREE.Color();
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
      tmp.copy(dark).lerp(tip, Math.min(1, t * 1.1));
      col.push(tmp.r, tmp.g, tmp.b, tmp.r, tmp.g, tmp.b);
    }
    for (let s = 0; s < rows; s++) {
      const i = start + s * 2;
      idx.push(i, i + 1, i + 3, i, i + 3, i + 2);
    }
  };

  const canes = 17;
  for (let i = 0; i < canes; i++) {
    const th = (2 * Math.PI * i) / canes + (r() - 0.5) * 0.6;
    const hdir = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
    const lc = 0.17 + r() * 0.1;
    const lean = 0.2 + r() * 0.35;
    const arch = 0.1 + r() * 0.3;
    const r0 = r() * 0.014;
    base.set(r0 * Math.cos(th), 0, r0 * Math.sin(th));
    const pts = Array.from({ length: 9 }, (_, k) => cane(k / 8, hdir, lc, lean, arch));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.0016, 4);
    stems.push(tube);
    const nl = 9 + Math.floor(r() * 4);
    for (let k = 0; k < nl; k++) {
      const t = Math.min(0.28 + (0.72 * (k + r() * 0.4)) / nl, 0.97);
      const dv = cane(Math.min(t + 0.02, 1), hdir, lc, lean, arch).sub(cane(Math.max(t - 0.02, 0), hdir, lc, lean, arch)).normalize();
      const sd = new THREE.Vector3().crossVectors(dv, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(k % 2 ? 1 : -1);
      const ang = ((32 + r() * 23) * Math.PI) / 180;
      const dl = dv.clone().multiplyScalar(Math.cos(ang)).addScaledVector(sd, Math.sin(ang)).normalize();
      leaflet(cane(t, hdir, lc, lean, arch), dl, (0.07 + r() * 0.045) * (1 - 0.3 * t), 0.0058 + r() * 0.003, 0.5 + r() * 0.5);
    }
    leaflet(cane(1, hdir, lc, lean, arch), cane(1, hdir, lc, lean, arch).sub(cane(0.96, hdir, lc, lean, arch)).normalize(), 0.07, 0.006, 0.3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const leaves = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }));
  leaves.castShadow = true;
  // everything above is in plant-local axes (origin on the soil, y up)
  const holder = new THREE.Group();
  holder.position.copy(d(p.x, p.y, TZ + 0.077));
  holder.add(leaves);
  const caneMat = std(C.cane, 0.6);
  for (const geo of stems) holder.add(new THREE.Mesh(geo, caneMat));
  root.add(holder);
}

/** Black plastic holder: tall wavy front and back walls, a stack of white napkins standing inside. */
function napkins(root: THREE.Group): void {
  const p = onTable(stage.props.napkins.f, stage.props.napkins.t);
  const HL = 0.13; // along the table
  const HW = 0.05; // across
  const wall = 0.0028;
  const black = new THREE.MeshPhysicalMaterial({ color: C.black, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const top = (u: number): number => 0.062 + 0.02 * Math.cos(2 * Math.PI * u * 0.95) + 0.006 * u;
  // wavy wall profile in (along the table, up)
  const shape = new THREE.Shape();
  shape.moveTo(-HL / 2, 0);
  shape.lineTo(HL / 2, 0);
  const steps = 24;
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    shape.lineTo(-HL / 2 + HL * u, top(u));
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: wall, bevelEnabled: false });
  // local x -> along the table (-z in three), local y -> up, local z -> three +x
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)));
  const base = d(p.x, p.y, TZ);
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(geo, black);
    m.quaternion.copy(q);
    m.position.copy(base);
    m.position.x += side < 0 ? -HW / 2 : HW / 2 - wall;
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  }
  dbox(root, HW, HL, 0.004, p.x, p.y, TZ + 0.002, black, 0.001);
  for (const s of [-1, 1]) dbox(root, HW, wall, 0.03, p.x, p.y + s * (HL / 2 - wall / 2), TZ + 0.015, black, 0.001);

  // napkins: a stack of thin sheets standing inside, rising above the dip of the wave
  const r = rng(9);
  const n = 16;
  const span = HL - 0.012;
  const pitch = span / n;
  const paper = std(C.napkin, 0.9);
  for (let i = 0; i < n; i++) {
    const hgt = 0.074 + (r() - 0.5) * 0.008;
    const m = dbox(root, HW - 0.012, pitch - 0.0008, hgt, p.x + (r() - 0.5) * 0.004, p.y - span / 2 + pitch * (i + 0.5), TZ + 0.004 + hgt / 2, paper, 0.0012);
    m.rotation.z = ((r() - 0.5) * 5 * Math.PI) / 180;
  }
}

export function buildProps(root: THREE.Group): void {
  jar(root);
  plant(root);
  napkins(root);
}
