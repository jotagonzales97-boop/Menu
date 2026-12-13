import * as THREE from 'three';
import { productImage } from '@/config/assets';
import { stage } from '@/config/stage';
import { S } from '@/config/strings';
import { changeQty, emptyOrder, orderCount, type Order } from '@/core/menu/order';
import type { MenuData } from '@/core/menu/types';
import { ink, paperSettings } from './paper';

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
  face: THREE.Mesh;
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
export function createMenuSheet(): MenuSheet {
  const st = { menu: null as MenuData | null, productId: '', order: emptyOrder as Order };

  const frame = (pn: Panel, title: string): void => {
    const c = pn.ctx;
    c.clearRect(0, 0, pn.canvas.width, pn.canvas.height);
    c.fillStyle = P.cream;
    c.fillRect(0, 0, pn.canvas.width, pn.canvas.height);
    c.strokeStyle = P.panelMargin;
    c.lineWidth = 9;
    ink.rr(c, 16, 16, pn.canvas.width - 32, pn.canvas.height - 32, 30);
    c.stroke();
    // the real content is an HTML layer over the sheet once the camera has arrived; the paper only shows its title
    c.font = `800 ${Math.round(pn.canvas.width * 0.075)}px ${P.font}`;
    c.fillStyle = P.panelInk;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(title, pn.canvas.width / 2, pn.canvas.width * 0.12);
    pn.regions = [];
  };
  const paintIndex = (pn: Panel): void => frame(pn, S.stage.sheet.index);
  const paintCentre = (pn: Panel): void => frame(pn, S.stage.sheet.selection);
  const paintOrder = (pn: Panel): void => frame(pn, S.stage.sheet.yourOrder);

  /** The order as it is right now, for the payment screen. */
  function summary(): OrderSummary {
    return { menu: st.menu, order: st.order };
  }

  // ------------------------------------------------------------------ meshes
  const group = new THREE.Group();
  const mk = (id: PanelId, w: number, d: number, paint: (p: Panel) => void, flatOffset: number): Panel => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * K);
    canvas.height = Math.round(d * K);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d canvas unavailable');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = paperSettings.anisotropy;
    const geo = new THREE.PlaneGeometry(w, d);
    const face = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 }));
    face.position.set(flatOffset, 0, 0.012);
    face.receiveShadow = true;
    face.castShadow = true;
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: P.cream, roughness: 0.9, side: THREE.BackSide }));
    back.position.set(flatOffset, 0, 0);
    back.receiveShadow = true;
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
    pivot.add(face, back, glow);
    return { id, w, d, canvas, ctx, tex, face, pivot, glow, regions: [], paint };
  };

  // the sheets hang from the standing page and unfold toward the visitor; `back` is their fixed far edge
  const back = -H / 2 + PN.centreDepth;
  const centre = mk('centre', W, PN.sheetDepth, paintCentre, 0);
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
      const hit = ray.intersectObject(pn.face, false)[0];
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
      // the centre panel is part of the card; the side panels turn over after the cover is up
      const u = smooth(p, 0.7, 0.92);
      // ...and then roll out lengthwise, growing from the far edge
      const len = 0.4 + 0.6 * smooth(p, 0.78, 1);
      centre.pivot.scale.y = len;
      centre.pivot.position.y = back - (PN.sheetDepth * len) / 2;
      index.pivot.rotation.y = Math.PI * (1 - u);
      order.pivot.rotation.y = -Math.PI * (1 - u);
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

/** Loads a product picture; resolves null when it fails so the card keeps the previous one. */
export function loadProductImage(key: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = productImage(key);
  });
}
