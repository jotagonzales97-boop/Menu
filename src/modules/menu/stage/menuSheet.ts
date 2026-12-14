import * as THREE from 'three';
import { stage } from '@/config/stage';
import { S } from '@/config/strings';
import { money as formatMoney } from '@/shared/money';
import { changeQty, emptyOrder, orderCount, orderTotal, type Order } from '@/core/menu/order';
import type { MenuData } from '@/core/menu/types';
import { ink, paintCover, paperSettings } from './paper';

const P = stage.paper;
const PN = stage.card.panels;
const K = PN.pxPerUnit;
const W = stage.card.width;
const H = stage.card.height;

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
  run: () => void;
}

type Ctx = CanvasRenderingContext2D;

interface Panel {
  id: PanelId;
  w: number; // units
  d: number;
  canvas: HTMLCanvasElement;
  ctx: Ctx;
  tex: THREE.CanvasTexture;
  /** Every mesh that shows the canvas (a hinged panel has two), for taps. */
  faces: THREE.Mesh[];
  mats: THREE.MeshBasicMaterial[];
  /** The hinged far part of the sheet, when it has one. */
  flap: THREE.Group | null;
  pivot: THREE.Group;
  glow: THREE.Mesh;
  regions: Region[];
  paint: (p: Panel) => void;
}

/** What the payment screen needs: the menu (prices) and what was picked. */
export interface OrderSummary {
  menu: MenuData | null;
  order: Order;
}

export type PanelId = 'index' | 'centre' | 'order';
export type SheetHit = 'button' | { paper: PanelId } | null;

export interface MenuSheet {
  group: THREE.Group;
  setOpen(p: number): void;
  setMenu(menu: MenuData): void;
  /** Empties the order (after the receipt). */
  clearOrder(): void;
  /** Changes one product's quantity (from the order drawer). */
  adjust(id: string, delta: number): void;
  /** `focus`: the panel the camera is zoomed on; buttons only work on that one. */
  tap(ray: THREE.Raycaster, focus: PanelId | null): SheetHit;
  /** The sheet whose real content is on screen stays blank underneath; the others show their preview. */
  setCovered(panel: PanelId | null): void;
  /** Card-local corners of one panel, or of all of them, once unfolded. */
  corners(panel?: PanelId): THREE.Vector3[];
  /** Lights the edge of one panel in green ("touch here"), or none. */
  setGuide(panel: PanelId | null): void;
  /** Animates the glow; call every frame while a guide is shown. */
  pulse(ms: number): void;
  /** What the visitor has picked, so the camera can follow their steps. */
  selectedId(): string;
  orderCount(): number;
  /** The order as it is right now, for the payment screen. */
  summary(): OrderSummary;
}

/**
 * The paper panels of the card. The centre one lies in the front half of the card and shows the
 * chosen product; the index folds out to its left and the order to its right. Each is painted on a
 * canvas with code; taps are matched against the buttons drawn on it.
 */
export function createMenuSheet(marble: HTMLImageElement | null = null): MenuSheet {
  const st = { menu: null as MenuData | null, productId: '', order: emptyOrder as Order };

  /** Sheets whose real content (the HTML layer) is on screen: they stay blank underneath it. */
  const covered = new Set<PanelId>();

  /** One line of the sheet preview: text on the left, optional price on the right. */
  const line = (c: Ctx, left: string, right: string, x: number, y: number, w: number, size: number, bold = false): void => {
    c.font = `${bold ? 800 : 600} ${size}px Lato, sans-serif`;
    c.fillStyle = P.panelInk;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    let text = left;
    const room = w - (right ? c.measureText(right).width + size : 0);
    while (text.length > 1 && c.measureText(text).width > room) text = `${text.slice(0, -2)}…`;
    c.fillText(text, x, y);
    if (right) {
      c.textAlign = 'right';
      c.fillStyle = P.panelMuted;
      c.fillText(right, x + w, y);
    }
  };

  /**
   * What the sheet will show, drawn small while it unfolds so it is never a blank page; the real layer
   * replaces it once the camera has arrived.
   */
  const preview = (pn: Panel): void => {
    const c = pn.ctx;
    const cw = pn.canvas.width;
    const x = cw * 0.1;
    const w = cw * 0.8;
    const size = cw * 0.052;
    const gap = size * 2.1;
    const title = pn.id === 'index' ? S.stage.menu.title : pn.id === 'centre' ? S.stage.cart.title : S.stage.pay.title;
    c.font = `900 ${cw * 0.115}px Lato, sans-serif`;
    c.fillStyle = P.panelInk;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(title, x, cw * 0.17);
    let y = cw * 0.17 + gap * 1.5;
    const limit = pn.canvas.height - cw * 0.14;
    const money = (cents: number): string => formatMoney(cents, st.menu?.currency ?? '');
    const rule = (): void => {
      c.strokeStyle = P.panelMuted;
      c.globalAlpha = 0.25;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, y + gap / 2);
      c.lineTo(x + w, y + gap / 2);
      c.stroke();
      c.globalAlpha = 1;
    };
    const menu = st.menu;
    if (!menu) return;
    if (pn.id === 'index') {
      for (const cat of [...menu.categories].sort((a, b) => a.order - b.order)) {
        if (y > limit) break;
        ink.rr(c, x, y - gap * 0.42, w, gap * 0.84, gap * 0.42);
        c.fillStyle = P.panelBand;
        c.fill();
        c.font = `800 ${size}px Lato, sans-serif`;
        c.fillStyle = P.panelBandText;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillText(cat.name, x + size, y);
        y += gap;
        for (const p of menu.products.filter((q) => q.categoryId === cat.id).slice(0, 2)) {
          if (y > limit) break;
          line(c, p.name, money(p.price), x, y, w, size * 0.9);
          rule();
          y += gap * 0.9;
        }
        y += gap * 0.3;
      }
      return;
    }
    const lines = menu.products.filter((p) => (st.order.get(p.id) ?? 0) > 0);
    if (lines.length === 0) {
      c.font = `600 ${size}px Lato, sans-serif`;
      c.fillStyle = P.panelMuted;
      c.textAlign = 'left';
      c.fillText(S.stage.cart.empty, x, y);
      return;
    }
    for (const p of lines) {
      if (y > limit) break;
      const q = st.order.get(p.id) ?? 0;
      line(c, `${q} × ${p.name}`, money(p.price * q), x, y, w, size);
      rule();
      y += gap;
    }
    y += gap * 0.3;
    line(c, pn.id === 'order' ? S.stage.pay.total : S.stage.cart.subtotal, money(orderTotal(menu, st.order)), x, y, w, size * 1.15, true);
  };

  const frame = (pn: Panel): void => {
    const c = pn.ctx;
    c.clearRect(0, 0, pn.canvas.width, pn.canvas.height);
    paintCover(c, marble, pn.canvas.width, pn.canvas.height, P.cream);
    c.strokeStyle = P.panelMargin;
    c.lineWidth = 9;
    ink.rr(c, 16, 16, pn.canvas.width - 32, pn.canvas.height - 32, 30);
    c.stroke();
    // while the sheet unfolds it shows a small copy of its content; once the camera is on it, the real HTML layer takes over
    if (!covered.has(pn.id)) preview(pn);
    pn.regions = [];
  };
  const paintIndex = frame;
  const paintCentre = frame;
  const paintOrder = frame;

  /** The order as it is right now, for the payment screen. */
  function summary(): OrderSummary {
    return { menu: st.menu, order: st.order };
  }

  // ------------------------------------------------------------------ meshes
  const group = new THREE.Group();
  /** `fold`: depth of the part that stays on the card; the rest is a flap hinged there that folds out toward the visitor. */
  const mk = (id: PanelId, w: number, d: number, paint: (p: Panel) => void, flatOffset: number, fold = 0): Panel => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * K);
    canvas.height = Math.round(d * K);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d canvas unavailable');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = paperSettings.anisotropy;
    const faceMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    const backMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.BackSide });
    const faces: THREE.Mesh[] = [];
    /** A piece of the sheet: depth `len`, centred `cy` from the sheet's middle, showing the matching part of the canvas. */
    const piece = (len: number, cy: number, parent: THREE.Object3D, mat: THREE.Material, z: number): THREE.Mesh => {
      const geo = new THREE.PlaneGeometry(w, len);
      const uv = geo.getAttribute('uv');
      const top = 0.5 + (cy + len / 2) / d;
      const bottom = 0.5 + (cy - len / 2) / d;
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) > 0.5 ? top : bottom);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(flatOffset, cy, z);
      parent.add(m);
      return m;
    };
    const near = fold > 0 ? fold : d;
    const nearY = d / 2 - near / 2;
    const face = piece(near, nearY, new THREE.Group(), faceMat, 0.012);
    const base = new THREE.Group();
    base.add(face);
    faces.push(face);
    const backNear = piece(near, nearY, base, backMat, 0);
    let flap: THREE.Group | null = null;
    if (fold > 0) {
      flap = new THREE.Group();
      flap.position.y = d / 2 - fold; // the hinge: the card's front edge
      const farLen = d - fold;
      const faceB = piece(farLen, -farLen / 2, flap, faceMat, 0.012);
      const backB = piece(farLen, -farLen / 2, flap, backMat, 0);
      // the flap shows the lower part of the canvas: from its bottom edge (v = 0) up to the hinge
      for (const m of [faceB, backB]) {
        const uv = m.geometry.getAttribute('uv');
        const pos = m.geometry.getAttribute('position');
        for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) > 0 ? farLen / d : 0);
      }
      for (const m of [faceB, backB]) {
        m.receiveShadow = true;
        m.castShadow = true;
      }
      faces.push(faceB);
      base.add(flap);
    }
    for (const m of [face, backNear]) {
      m.receiveShadow = true;
      m.castShadow = true;
    }
    const pivot = new THREE.Group();
    // green halo just outside the panel edge: a blurred rounded outline, hidden until guided
    const pad = 0.5;
    const gk = 80;
    const gc = document.createElement('canvas');
    gc.width = Math.round((w + pad * 2) * gk);
    gc.height = Math.round((d + pad * 2) * gk);
    const g2 = gc.getContext('2d');
    if (g2) {
      g2.shadowColor = P.glow;
      g2.shadowBlur = 30;
      g2.strokeStyle = P.glow;
      g2.lineWidth = 14;
      for (let i = 0; i < 3; i++) {
        ink.rr(g2, pad * gk, pad * gk, w * gk, d * gk, 22);
        g2.stroke();
      }
    }
    const gt = new THREE.CanvasTexture(gc);
    gt.colorSpace = THREE.SRGBColorSpace;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w + pad * 2, d + pad * 2), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    glow.position.set(flatOffset, 0, 0.03);
    glow.visible = false;
    glow.renderOrder = 5;
    pivot.add(base, glow);
    return { id, w, d, canvas, ctx, tex, faces, mats: [faceMat, backMat], flap, pivot, glow, regions: [], paint };
  };

  // the sheets hang from the standing page and unfold toward the visitor; `back` is their fixed far edge
  const back = -H / 2 + PN.centreDepth;
  const centre = mk('centre', W, PN.sheetDepth, paintCentre, 0, PN.centreDepth);
  const sideShift = (PN.sheetDepth - PN.sideDepth) / 2; // side sheets share the far edge
  centre.pivot.position.set(0, back - PN.sheetDepth / 2, 0.02);
  const index = mk('index', PN.indexWidth, PN.sideDepth, paintIndex, -PN.indexWidth / 2);
  index.pivot.position.set(-W / 2, sideShift, 0.03);
  const order = mk('order', PN.orderWidth, PN.sideDepth, paintOrder, PN.orderWidth / 2);
  order.pivot.position.set(W / 2, sideShift, 0.03);
  centre.pivot.add(index.pivot, order.pivot);
  group.add(centre.pivot);
  const panels = [centre, index, order];

  // Lato (the owner's menu typeface) is a web font: repaint once it is ready
  void Promise.all(['400', '700', '800', '900'].map((wt) => document.fonts.load(`${wt} 40px Lato`))).then(() => refresh());

  let interactive = false;
  let guided: PanelId | null = null;

  function refresh(): void {
    for (const pn of panels) {
      pn.paint(pn);
      pn.tex.needsUpdate = true;
    }
  }

  function setMenu(menu: MenuData): void {
    st.menu = menu;
    if (!menu.products.some((p) => p.id === st.productId)) st.productId = menu.products[0]?.id ?? '';
    refresh();
  }

  function tap(ray: THREE.Raycaster, focus: PanelId | null): SheetHit {
    if (!interactive) return null;
    for (const pn of panels) {
      const hit = ray.intersectObjects(pn.faces, false)[0];
      if (!hit?.uv) continue;
      const x = hit.uv.x * pn.canvas.width;
      const y = (1 - hit.uv.y) * pn.canvas.height;
      // a panel that is not zoomed yet only asks for the zoom: its buttons stay quiet
      if (pn.id !== focus) return { paper: pn.id };
      const r = pn.regions.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
      if (!r) return { paper: pn.id };
      r.run();
      refresh();
      return 'button';
    }
    return null;
  }

  const smooth = (p: number, from: number, to: number): number => {
    const x = Math.min(1, Math.max(0, (p - from) / (to - from)));
    return x * x * (3 - 2 * x);
  };

  return {
    group,
    setMenu,
    clearOrder(): void {
      st.order = emptyOrder;
      refresh();
    },
    adjust(id: string, delta: number): void {
      st.order = changeQty(st.order, id, delta);
      refresh();
    },
    tap,
    setCovered(panel: PanelId | null): void {
      const was = [...covered][0] ?? null;
      if (was === panel) return;
      covered.clear();
      if (panel) covered.add(panel);
      refresh();
    },
    setGuide(id: PanelId | null): void {
      guided = id;
      for (const pn of panels) pn.glow.visible = pn.id === id;
    },
    pulse(ms: number): void {
      const o = 0.55 + 0.45 * Math.sin(ms * 0.005);
      for (const pn of panels) if (pn.id === guided) (pn.glow.material as THREE.MeshBasicMaterial).opacity = o;
    },
    selectedId: () => st.productId,
    orderCount: () => orderCount(st.order),
    summary,
    setOpen(p: number): void {
      // the cover goes up first (p 0 - 0.62); then the sheets unfold one after the other:
      // the middle one folds out toward the visitor, then the order opens to the right, then the index to the left
      const fl = smooth(p, 0.62, 0.78);
      const r = smooth(p, 0.78, 0.89);
      const l = smooth(p, 0.89, 1);
      // the part on the card is the card's own page from the start; the flap only shows once the cover is up
      if (centre.flap) centre.flap.visible = p > 0.6;
      if (centre.flap) {
        centre.flap.rotation.x = -Math.PI * (1 - fl);
        centre.flap.position.z = 0.03 * (1 - fl);
      }
      order.pivot.rotation.y = -Math.PI * (1 - r);
      index.pivot.rotation.y = Math.PI * (1 - l);
      // a side sheet lies on the middle one until its turn: it only shows once it starts to move
      for (const [pn, t] of [[order, r], [index, l]] as const) {
        pn.pivot.visible = t > 0.001;
        for (const m of pn.mats) {
          m.transparent = t < 1;
          m.opacity = Math.min(1, t * 6);
        }
      }
      interactive = p >= 0.99;
    },
    corners(panel?: PanelId): THREE.Vector3[] {
      const z = 0.05;
      const y0 = back - (panel === 'index' || panel === 'order' ? PN.sideDepth : PN.sheetDepth);
      const y1 = back;
      let x0 = -W / 2 - PN.indexWidth;
      let x1 = W / 2 + PN.orderWidth;
      if (panel === 'centre') [x0, x1] = [-W / 2, W / 2];
      if (panel === 'index') [x0, x1] = [-W / 2 - PN.indexWidth, -W / 2];
      if (panel === 'order') [x0, x1] = [W / 2, W / 2 + PN.orderWidth];
      return [new THREE.Vector3(x0, y0, z), new THREE.Vector3(x1, y0, z), new THREE.Vector3(x0, y1, z), new THREE.Vector3(x1, y1, z)];
    },
  };
}
