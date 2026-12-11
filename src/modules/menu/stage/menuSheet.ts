import * as THREE from 'three';
import { stage } from '@/config/stage';
import { S } from '@/config/strings';
import { formatMoney } from '@/core/money';
import { changeQty, emptyOrder, orderCount, orderTotal, type Order } from '@/core/menu/order';
import type { MenuData, Product } from '@/core/menu/types';
import { ink, paperSettings } from './paper';

const P = stage.paper;
const CW = 1536; // canvas width; two panels stacked: 1536 x 512 each
const PH = 512;
const ROWS = 2;

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
  run: () => void;
}

export interface MenuSheet {
  /** Origin at the card's near edge, on the table. Panels unfold toward -y. */
  group: THREE.Group;
  setOpen(p: number): void;
  setMenu(menu: MenuData): void;
  /** Handles a tap on the unfolded sheet; true when it hit a button. */
  tap(ray: THREE.Raycaster): boolean;
}

/**
 * The sheet that unfolds from the card: menu options on the first panel, the order on the second.
 * It is one canvas painted with code; taps are matched against the buttons drawn on it.
 */
export function createMenuSheet(onSelect: (p: Product | null) => void): MenuSheet {
  const main = document.createElement('canvas');
  main.width = CW;
  main.height = PH * 2;
  const c = main.getContext('2d');
  if (!c) throw new Error('2d canvas unavailable');

  const st = { menu: null as MenuData | null, categoryId: '', productId: '', rowStart: 0, order: emptyOrder as Order };
  let regions: Region[] = [];

  const items = (): Product[] => (st.menu ? st.menu.products.filter((p) => p.categoryId === st.categoryId) : []);
  const selected = (): Product | undefined => st.menu?.products.find((p) => p.id === st.productId);

  // ---- the two panels (front face with the picture, plain back)
  const W = stage.card.sheet.width;
  const D = stage.card.sheet.panelDepth;
  const makePanel = (half: 0 | 1) => {
    const canvas = document.createElement('canvas');
    canvas.width = CW;
    canvas.height = PH;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = paperSettings.anisotropy;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 }));
    front.position.set(0, -D / 2, 0.012);
    front.receiveShadow = true;
    front.castShadow = true;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: P.cream, roughness: 0.9, side: THREE.BackSide }));
    back.position.set(0, -D / 2, 0);
    const pivot = new THREE.Group();
    pivot.add(front, back);
    return { pivot, front, canvas, tex, half };
  };
  const a = makePanel(0);
  const b = makePanel(1);
  b.pivot.position.y = -D;
  a.pivot.add(b.pivot);
  const group = new THREE.Group();
  group.add(a.pivot);
  group.position.set(0, -stage.card.height / 2, -0.3);
  group.visible = false;

  let interactive = false;

  // ---- painting
  const btn = (x: number, y: number, w: number, h: number, fill: string, run: () => void) => {
    c.fillStyle = fill;
    ink.rr(c, x, y, w, h, h / 2);
    c.fill();
    regions.push({ x, y, w, h, run });
  };

  function wrap(text: string, maxW: number, max: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (c!.measureText(next).width > maxW && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines.slice(0, max);
  }

  function paint(): void {
    regions = [];
    c!.clearRect(0, 0, CW, PH * 2);
    c!.fillStyle = P.cream;
    c!.fillRect(0, 0, CW, PH * 2);
    c!.strokeStyle = P.foil;
    c!.lineWidth = 5;
    ink.rr(c!, 14, 14, CW - 28, PH * 2 - 28, 30);
    c!.stroke();
    c!.setLineDash([14, 12]);
    c!.beginPath();
    c!.moveTo(40, PH);
    c!.lineTo(CW - 40, PH);
    c!.stroke();
    c!.setLineDash([]);
    c!.textBaseline = 'middle';

    const menu = st.menu;
    if (!menu || menu.products.length === 0) {
      c!.fillStyle = P.deep;
      c!.font = `700 52px ${P.font}`;
      c!.textAlign = 'center';
      c!.fillText(S.stage.sheet.emptyMenu, CW / 2, PH);
      return;
    }

    // panel 1: category tabs + product rows
    c!.font = `800 54px ${P.font}`;
    let x = 44;
    for (const cat of menu.categories) {
      const w = c!.measureText(cat.name).width + 72;
      const on = cat.id === st.categoryId;
      btn(x, 30, w, 100, on ? P.deep : P.blush, () => {
        st.categoryId = cat.id;
        st.rowStart = 0;
        st.productId = items()[0]?.id ?? '';
      });
      c!.fillStyle = on ? P.cream : P.deep;
      c!.textAlign = 'center';
      c!.fillText(cat.name, x + w / 2, 82);
      x += w + 18;
    }
    const list = items();
    const shown = list.slice(st.rowStart, st.rowStart + ROWS);
    shown.forEach((p, i) => {
      const y = 154 + i * 172;
      const on = p.id === st.productId;
      btn(44, y, CW - 190, 150, on ? P.blush : P.white, () => (st.productId = p.id));
      c!.textAlign = 'left';
      c!.fillStyle = P.deep;
      c!.font = `800 68px ${P.font}`;
      c!.fillText(p.name, 84, y + 76, CW - 640);
      c!.textAlign = 'right';
      c!.fillStyle = P.tagInk;
      c!.fillText(p.available ? formatMoney(p.price, menu.currency) : S.stage.sheet.soldOut, CW - 250, y + 76);
    });
    if (list.length > ROWS) {
      const up = st.rowStart > 0;
      const down = st.rowStart + ROWS < list.length;
      for (const [dir, y, on] of [[-1, 154, up], [1, 154 + 172, down]] as const) {
        c!.globalAlpha = on ? 1 : 0.3;
        btn(CW - 120, y, 76, 150, P.blush, () => on && (st.rowStart += dir));
        c!.fillStyle = P.deep;
        c!.beginPath();
        const cy = y + 75;
        c!.moveTo(CW - 82 - 20, cy + dir * -10 + (dir > 0 ? -6 : 6));
        c!.lineTo(CW - 82 + 20, cy + dir * -10 + (dir > 0 ? -6 : 6));
        c!.lineTo(CW - 82, cy + dir * 14);
        c!.closePath();
        c!.fill();
        c!.globalAlpha = 1;
      }
    }

    // panel 2: the chosen product and the order
    const p = selected();
    const top = PH + 30;
    if (p) {
      c!.textAlign = 'left';
      c!.fillStyle = P.deep;
      c!.font = `800 76px ${P.font}`;
      c!.fillText(p.name, 60, top + 46, CW - 560);
      c!.font = `600 42px ${P.fontSans}`;
      c!.fillStyle = P.tagInk;
      wrap(p.description, CW - 160, 2).forEach((l, i) => c!.fillText(l, 60, top + 120 + i * 54));
      c!.textAlign = 'right';
      c!.fillStyle = P.deep;
      c!.font = `800 76px ${P.font}`;
      c!.fillText(formatMoney(p.price, menu.currency), CW - 60, top + 46);

      const qty = st.order.get(p.id) ?? 0;
      const cy = top + 300;
      btn(60, cy - 66, 132, 132, P.blush, () => (st.order = changeQty(st.order, p.id, -1)));
      c!.fillStyle = P.deep;
      c!.font = `800 84px ${P.font}`;
      c!.textAlign = 'center';
      c!.fillText('−', 126, cy + 4);
      c!.fillText(String(qty), 286, cy + 4);
      c!.globalAlpha = p.available ? 1 : 0.35;
      btn(380, cy - 66, 132, 132, P.pink, () => p.available && (st.order = changeQty(st.order, p.id, 1)));
      c!.globalAlpha = 1;
      c!.fillStyle = P.deep;
      c!.fillText('+', 446, cy + 4);
    }
    const count = orderCount(st.order);
    c!.textAlign = 'right';
    c!.fillStyle = P.deep;
    c!.font = `700 46px ${P.font}`;
    c!.fillText(`${S.stage.sheet.yourOrder}: ${count ? S.stage.sheet.items(count) : S.stage.sheet.noItems}`, CW - 60, top + 262);
    c!.font = `800 72px ${P.font}`;
    c!.fillText(`${S.stage.sheet.total} ${formatMoney(orderTotal(menu, st.order), menu.currency)}`, CW - 60, top + 340);
  }

  function refresh(): void {
    paint();
    for (const panel of [a, b]) {
      const pc = panel.canvas.getContext('2d');
      pc?.clearRect(0, 0, CW, PH);
      pc?.drawImage(main, 0, panel.half * PH, CW, PH, 0, 0, CW, PH);
      panel.tex.needsUpdate = true;
    }
    onSelect(selected() ?? null);
  }

  function setMenu(menu: MenuData): void {
    st.menu = menu;
    const cat = menu.categories.find((x) => x.id === st.categoryId) ?? menu.categories.find((x) => menu.products.some((p) => p.categoryId === x.id));
    st.categoryId = cat?.id ?? '';
    if (!menu.products.some((p) => p.id === st.productId && p.categoryId === st.categoryId)) st.productId = items()[0]?.id ?? '';
    st.rowStart = 0;
    refresh();
  }

  function tap(ray: THREE.Raycaster): boolean {
    if (!interactive) return false;
    for (const panel of [a, b]) {
      const hit = ray.intersectObject(panel.front, false)[0];
      if (!hit?.uv) continue;
      const x = hit.uv.x * CW;
      const y = panel.half * PH + (1 - hit.uv.y) * PH;
      const r = regions.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
      if (!r) return false;
      r.run();
      refresh();
      return true;
    }
    return false;
  }

  return {
    group,
    setMenu,
    tap,
    setOpen(p: number): void {
      const u = easeUnfold(p, 0.55, 0.8);
      const v = easeUnfold(p, 0.74, 0.97);
      a.pivot.rotation.x = -Math.PI * (1 - u);
      b.pivot.rotation.x = -Math.PI * (1 - v);
      group.visible = p > 0.5;
      interactive = p >= 0.99;
    },
  };
}

const easeUnfold = (p: number, from: number, to: number): number => {
  const x = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return x * x * (3 - 2 * x);
};
