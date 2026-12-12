import * as THREE from 'three';
import { productImage } from '@/config/assets';
import { stage } from '@/config/stage';
import { S } from '@/config/strings';
import { changeQty, emptyOrder, MAX_QTY, orderCount, orderTotal, type Order } from '@/core/menu/order';
import type { MenuData, Product } from '@/core/menu/types';
import { money as formatMoney } from '@/shared/money';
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
export function createMenuSheet(onSelect: (p: Product | null) => void, onPay: (o: OrderSummary) => void): MenuSheet {
  const st = { menu: null as MenuData | null, productId: '', indexStart: 0, order: emptyOrder as Order };

  const product = (): Product | undefined => st.menu?.products.find((p) => p.id === st.productId);
  const money = (cents: number): string => formatMoney(cents, st.menu?.currency ?? 'USD');

  // small product pictures beside the names: loaded on first sight, the sheets repaint when one arrives
  const thumbs = new Map<string, HTMLImageElement>();
  const asked = new Set<string>();
  const thumb = (c: Ctx, p: Product, x: number, y: number, size: number): void => {
    const img = thumbs.get(p.image);
    c.save();
    ink.rr(c, x, y, size, size, size * 0.22);
    c.clip();
    if (img && img.naturalWidth > 0) {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      c.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, x, y, size, size);
    } else {
      c.fillStyle = P.panelBtn;
      c.fillRect(x, y, size, size);
      if (!asked.has(p.image)) {
        asked.add(p.image);
        void loadProductImage(p.image).then((loaded) => {
          if (!loaded) return;
          thumbs.set(p.image, loaded);
          refresh();
        });
      }
    }
    c.restore();
  };

  const font = (c: Ctx, weight: number, px: number, sans = false): void => {
    c.font = `${weight} ${px}px ${sans ? P.fontSans : P.font}`;
  };
  const text = (c: Ctx, s: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left', maxW?: number): void => {
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'middle';
    if (maxW) c.fillText(s, x, y, maxW);
    else c.fillText(s, x, y);
  };
  const btn = (pn: Panel, x: number, y: number, w: number, h: number, fill: string, run: () => void, alpha = 1, clickable = true): void => {
    const c = pn.ctx;
    c.globalAlpha = alpha;
    c.fillStyle = fill;
    ink.rr(c, x, y, w, h, Math.min(h / 2, 40));
    c.fill();
    c.globalAlpha = 1;
    if (alpha === 1 && clickable) pn.regions.push({ x, y, w, h, run });
  };
  const frame = (pn: Panel): void => {
    const c = pn.ctx;
    c.clearRect(0, 0, pn.canvas.width, pn.canvas.height);
    c.fillStyle = P.cream;
    c.fillRect(0, 0, pn.canvas.width, pn.canvas.height);
    c.strokeStyle = P.panelMargin;
    c.lineWidth = 9;
    ink.rr(c, 16, 16, pn.canvas.width - 32, pn.canvas.height - 32, 30);
    c.stroke();
    pn.regions = [];
  };
  const wrap = (c: Ctx, s: string, maxW: number, max: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of s.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (c.measureText(next).width > maxW && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines.slice(0, max);
  };
  const stepper = (pn: Panel, cx: number, cy: number, size: number, id: string, qty: number, canAdd: boolean): void => {
    const c = pn.ctx;
    btn(pn, cx - size * 1.9, cy - size / 2, size, size, P.panelBtn, () => (st.order = changeQty(st.order, id, -1)));
    btn(pn, cx + size * 0.9, cy - size / 2, size, size, P.panelBtnStrong, () => (st.order = changeQty(st.order, id, 1)), canAdd && qty < MAX_QTY ? 1 : 0.35);
    font(c, 800, size * 0.8);
    text(c, '−', cx - size * 1.4, cy + 3, P.panelInk, 'center');
    text(c, '+', cx + size * 1.4, cy + 3, P.panelBandText, 'center');
    text(c, String(qty), cx, cy + 3, P.panelInk, 'center');
  };

  // ------------------------------------------------------------------ the three panels
  function paintIndex(pn: Panel): void {
    frame(pn);
    const c = pn.ctx;
    const menu = st.menu;
    font(c, 800, 88);
    text(c, S.stage.sheet.index, pn.canvas.width / 2, 92, P.panelInk, 'center');
    if (!menu || menu.products.length === 0) {
      font(c, 600, 38, true);
      text(c, S.stage.sheet.emptyMenu, pn.canvas.width / 2, pn.canvas.height / 2, P.panelMuted, 'center', pn.canvas.width - 80);
      return;
    }
    type Entry = { h: number; draw: (y: number) => void };
    const entries: Entry[] = [];
    for (const cat of menu.categories) {
      const items = menu.products.filter((p) => p.categoryId === cat.id);
      if (items.length === 0) continue;
      entries.push({
        h: 96,
        draw: (y) => {
          btn(pn, 36, y + 10, pn.canvas.width - 72, 66, P.panelBand, () => undefined, 1, false);
          font(c, 800, 42);
          text(c, cat.name.toUpperCase(), 66, y + 44, P.panelBandText);
        },
      });
      for (const p of items) {
        entries.push({
          h: 116,
          draw: (y) => {
            const on = p.id === st.productId;
            btn(pn, 36, y + 5, pn.canvas.width - 72, 104, on ? P.panelRowOn : P.panelRow, () => (st.productId = p.id));
            thumb(c, p, 56, y + 15, 84);
            font(c, 700, 50);
            text(c, p.name, 164, y + 58, P.panelInk, 'left', pn.canvas.width - 164 - 300);
            font(c, 700, 40, true);
            text(c, p.available ? money(p.price) : S.stage.sheet.soldOut, pn.canvas.width - 60, y + 58, P.panelMuted, 'right');
          },
        });
      }
    }
    // a window of entries that fits; arrows page through when the menu is longer
    const top = 150;
    const room = pn.canvas.height - top - 84;
    const start = Math.min(st.indexStart, Math.max(0, entries.length - 1));
    let used = 0;
    let end = start;
    while (end < entries.length && used + entries[end]!.h <= room) used += entries[end++]!.h;
    if (end === start) end = start + 1;
    let y = top;
    for (let i = start; i < end; i++) {
      entries[i]!.draw(y);
      y += entries[i]!.h;
    }
    if (start > 0 || end < entries.length) {
      const cy = pn.canvas.height - 62;
      const draw = (cx: number, dir: -1 | 1, on: boolean): void => {
        btn(pn, cx - 60, cy - 34, 120, 68, P.panelBtn, () => (st.indexStart = dir < 0 ? Math.max(0, start - 3) : Math.min(entries.length - 1, start + 3)), on ? 1 : 0.3);
        c.fillStyle = P.panelInk;
        c.beginPath();
        c.moveTo(cx - 20, cy + dir * 10);
        c.lineTo(cx + 20, cy + dir * 10);
        c.lineTo(cx, cy - dir * 12);
        c.closePath();
        c.fill();
      };
      draw(pn.canvas.width / 2 - 90, -1, start > 0);
      draw(pn.canvas.width / 2 + 90, 1, end < entries.length);
    }
  }

  function paintCentre(pn: Panel): void {
    frame(pn);
    const c = pn.ctx;
    const w = pn.canvas.width;
    const h = pn.canvas.height;
    const p = product();
    if (!p) {
      font(c, 700, 80);
      text(c, S.stage.sheet.pickOne, w / 2, h / 2, P.panelMuted, 'center', w - 160);
      return;
    }
    thumb(c, p, 96, 70, 170);
    font(c, 800, 124);
    text(c, p.name, 306, 156, P.panelInk, 'left', w - 306 - 96 - 520);
    text(c, p.available ? money(p.price) : S.stage.sheet.soldOut, w - 96, 156, P.panelBand, 'right');
    c.strokeStyle = P.panelMargin;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(96, 276);
    c.lineTo(w - 96, 276);
    c.stroke();
    font(c, 600, 64, true);
    wrap(c, p.description, w - 192, 3).forEach((l, i) => text(c, l, 96, 350 + i * 82, P.panelMuted));

    // two roomy columns: what it is made of, and the extras
    const colTop = 660;
    const colW = (w - 288) / 2;
    const col = (x: number, title: string, rows: { a: string; b?: string }[]): void => {
      btn(pn, x, colTop - 46, colW, 92, P.panelBand, () => undefined, 1, false);
      font(c, 800, 54);
      text(c, title.toUpperCase(), x + 32, colTop, P.panelBandText);
      rows.slice(0, 6).forEach((r, i) => {
        const y = colTop + 118 + i * 112;
        font(c, 600, 66, true);
        text(c, `•  ${r.a}`, x + 16, y, P.panelInk, 'left', colW - (r.b ? 330 : 30));
        if (r.b) text(c, r.b, x + colW - 12, y, P.panelMuted, 'right');
      });
    };
    col(96, S.stage.sheet.ingredients, p.ingredients.map((a) => ({ a })));
    col(96 + colW + 96, S.stage.sheet.extras, p.extras.length ? p.extras.map((e) => ({ a: e.name, b: `+${money(e.price)}` })) : [{ a: S.stage.sheet.noExtras }]);

    // add to the order
    const qty = st.order.get(p.id) ?? 0;
    font(c, 700, 68);
    text(c, S.stage.sheet.addToOrder, 96, h - 180, P.panelInk, 'left');
    stepper(pn, w - 380, h - 180, 140, p.id, qty, p.available);
  }

  function paintOrder(pn: Panel): void {
    frame(pn);
    const c = pn.ctx;
    const w = pn.canvas.width;
    const h = pn.canvas.height;
    const menu = st.menu;
    font(c, 800, 88);
    text(c, S.stage.sheet.yourOrder, w / 2, 98, P.panelInk, 'center');
    const lines = menu ? menu.products.filter((p) => (st.order.get(p.id) ?? 0) > 0) : [];
    if (lines.length === 0) {
      font(c, 600, 54, true);
      text(c, S.stage.sheet.noItems, w / 2, 360, P.panelMuted, 'center', w - 80);
    }
    const rowH = 200;
    const top = 172;
    const maxRows = Math.max(1, Math.floor((h - top - 350) / rowH));
    lines.slice(0, maxRows).forEach((p, i) => {
      const y = top + i * rowH;
      const qty = st.order.get(p.id) ?? 0;
      btn(pn, 32, y, w - 64, rowH - 14, P.panelRow, () => undefined, 1, false);
      thumb(c, p, 56, y + 21, 144);
      font(c, 700, 54);
      text(c, p.name, 226, y + 56, P.panelInk, 'left', w - 226 - 56);
      font(c, 700, 44, true);
      text(c, money(p.price * qty), 226, y + 138, P.panelMuted, 'left');
      stepper(pn, w - 208, y + 134, 80, p.id, qty, p.available);
    });
    if (lines.length > maxRows) {
      font(c, 600, 36, true);
      text(c, S.stage.sheet.moreItems(lines.length - maxRows), w / 2, top + maxRows * rowH + 4, P.panelMuted, 'center');
    }
    const count = orderCount(st.order);
    const drop = stage.card.payEnabled ? 0 : 130; // no pay button yet: the total sits lower
    font(c, 600, 46, true);
    text(c, count ? S.stage.sheet.items(count) : '', 52, h - 316 + drop, P.panelMuted, 'left');
    c.strokeStyle = P.panelMargin;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(44, h - 284 + drop);
    c.lineTo(w - 44, h - 284 + drop);
    c.stroke();
    font(c, 800, 60);
    text(c, S.stage.sheet.total, 52, h - 226 + drop, P.panelInk, 'left');
    font(c, 800, 68);
    text(c, menu ? money(orderTotal(menu, st.order)) : '', w - 52, h - 226 + drop, P.panelInk, 'right');
    if (!stage.card.payEnabled) return;
    const can = count > 0;
    btn(pn, 44, h - 166, w - 88, 112, P.panelBtnStrong, () => can && onPay(summary()), can ? 1 : 0.35);
    font(c, 800, 62);
    text(c, S.stage.sheet.pay, w / 2, h - 110, P.panelBandText, 'center');
  }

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

  let interactive = false;
  let guided: PanelId | null = null;

  function refresh(): void {
    for (const pn of panels) {
      pn.paint(pn);
      pn.tex.needsUpdate = true;
    }
    const p = product();
    onSelect(p ?? null);
  }

  function setMenu(menu: MenuData): void {
    st.menu = menu;
    if (!menu.products.some((p) => p.id === st.productId)) st.productId = menu.products[0]?.id ?? '';
    st.indexStart = 0;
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
