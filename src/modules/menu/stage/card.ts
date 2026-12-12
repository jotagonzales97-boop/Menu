import * as THREE from 'three';
import { assets } from '@/config/assets';
import { stage } from '@/config/stage';
import { S } from '@/config/strings';
import { toRad, window01 } from '@/core/orbit';
import type { MenuData } from '@/core/menu/types';
import { createMenuSheet, loadProductImage, type PanelId, type SheetHit } from './menuSheet';
import { flower, ink, leafRing, paperSettings, rng, sheet } from './paper';

const P = stage.paper;
const W = stage.card.width;
const H = stage.card.height;
const DEPTH = stage.card.depth;
/** Depth of the meadow strip; the rest of the base is the menu panel. */
const MEADOW = H - stage.card.panels.centreDepth;

/** The card, in its own units (10 x 7). Local axes: x right, y toward the hinge (far edge), z up out of the face. */
export interface Card {
  root: THREE.Group;
  /** Invisible box over the card, for tap detection. */
  hit: THREE.Mesh;
  /** 0 = closed on the table, 1 = fully open. */
  setOpen(p: number): void;
  /** Fills the menu sheet and the photo from the menu. */
  setMenu(menu: MenuData): void;
  /** Handles a tap: a menu button, plain paper of a panel, or the closed card itself. */
  tap(ray: THREE.Raycaster): SheetHit | 'card';
  /** Points (card units, local axes) the camera must keep on screen. */
  framePoints(mode: 'closed' | 'open' | 'read', panel?: PanelId): THREE.Vector3[];
}

const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => {
  o.position.set(x, y, z);
  return o;
};

/** Cut-out window of the cover, in canvas pixels of a 1000 x 700 sheet. */
const WIN = { cx: 500, cy: 268, rx: 322, ry: 222 };

/** Pictures painted onto the cover; loaded before the card is built (null = skipped if it fails). */
export interface CoverArt {
  logo: HTMLImageElement | null;
  beans: HTMLImageElement | null;
}

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

export async function loadCoverArt(): Promise<CoverArt> {
  const [logo, beans] = await Promise.all([loadImage(assets.brand.logo), loadImage(assets.brand.beans)]);
  return { logo, beans };
}

/** A picture as a paper sheet of the given size (card units). */
function pictureSheet(img: HTMLImageElement | null, w: number, h: number, edge: string, res = 2.4, src?: [number, number, number, number]): THREE.Group {
  return sheet({
    w,
    h,
    res,
    edge,
    draw(c, dw, dh) {
      if (!img) return;
      if (src) c.drawImage(img, src[0] * img.naturalWidth, src[1] * img.naturalHeight, src[2] * img.naturalWidth, src[3] * img.naturalHeight, 0, 0, dw, dh);
      else c.drawImage(img, 0, 0, dw, dh);
    },
  });
}

// ---------------------------------------------------------------------------- the cover (outside)

function buildCoverOutside(art: CoverArt): THREE.Group {
  const g = new THREE.Group();
  const z0 = 0.04;

  g.add(
    at(
      sheet({
        w: W,
        h: H,
        edge: P.edge,
        draw(c, w, h) {
          c.fillStyle = P.sky;
          c.fillRect(0, 0, w, h);
          c.fillStyle = P.skyLight;
          ink.ell(c, 500, 380, 300, 170);
          c.fill();
          c.fillStyle = P.mint;
          ink.ell(c, 330, 520, 260, 130);
          c.fill();
          c.fillStyle = P.hillFar;
          ink.ell(c, 700, 540, 260, 120);
          c.fill();
        },
      }),
      0,
      0,
      z0,
    ),
  );

  // sun, with a soft halo
  g.add(
    at(
      sheet({
        w: 1.7,
        h: 1.7,
        res: 3,
        draw(c, w, h) {
          c.fillStyle = P.sunHalo;
          ink.ell(c, w / 2, h / 2, 84);
          c.fill();
          c.fillStyle = P.sunCore;
          ink.ell(c, w / 2, h / 2, 55);
          c.fill();
        },
      }),
      1.75,
      1.75,
      z0 + 0.05 * DEPTH,
    ),
  );

  const ring = (face: string, rx: number, ry: number, puff: number, n: number, seed: number, z: number, edge: string, spread?: number) =>
    g.add(at(leafRing({ face, cx: WIN.cx, cy: WIN.cy, rx, ry, puff, n, seed, edge, spread }), 0, 0, z0 + z * DEPTH));
  ring(P.leafDark, WIN.rx - 4, WIN.ry - 4, 74, 15, 4, 0.13, P.rimDark, 0.12);
  ring(P.leaf, WIN.rx - 2, WIN.ry - 2, 58, 17, 9, 0.29, P.rimMid, 0.3);

  ring(P.leafLight, WIN.rx, WIN.ry, 42, 21, 6, 0.52, P.rimLight, 0.45);

  // the logo is the deepest layer: it shows through the window, under the leaves
  g.add(at(pictureSheet(art.logo, 3.1, 3.1, P.white), 0, (350 - WIN.cy) / 100, z0 + 0.08 * DEPTH));

  // pink-gold ring around the window
  g.add(
    at(
      sheet({
        w: W,
        h: H,
        edge: P.edge,
        draw(c, w, h) {
          c.fillStyle = P.blush;
          c.fillRect(0, 0, w, h);
          c.globalCompositeOperation = 'destination-out';
          ink.ell(c, WIN.cx, WIN.cy, WIN.rx + 4, WIN.ry + 4);
          c.fill();
        },
      }),
      0,
      0,
      z0 + 0.66 * DEPTH,
    ),
  );

  // cream frame with decorations
  g.add(
    at(
      sheet({
        w: W,
        h: H,
        edge: P.edge,
        draw(c, w, h) {
          c.fillStyle = P.cream;
          c.fillRect(0, 0, w, h);
          c.globalCompositeOperation = 'destination-out';
          ink.ell(c, WIN.cx, WIN.cy, WIN.rx + 14, WIN.ry + 14);
          c.fill();
          c.globalCompositeOperation = 'source-over';
          // scattered leaves, pressed into the paper
          const r = rng(3);
          c.fillStyle = P.pressedLeaf;
          for (let i = 0; i < 90; i++) {
            const x = r() * 1000;
            const y = r() * 700;
            const a = r() * 6.3;
            if (Math.hypot((x - WIN.cx) / (WIN.rx + 50), (y - WIN.cy) / (WIN.ry + 50)) < 1) continue;
            if ((y > 560 && x > 130 && x < 870) || x < 56 || x > 944 || y < 56 || y > 644) continue;
            c.save();
            c.translate(x, y);
            c.rotate(a);
            ink.ell(c, 0, 0, 12, 5.5);
            c.fill();
            c.restore();
          }
          // foil lines
          c.strokeStyle = P.foil;
          c.fillStyle = P.foil;
          c.lineWidth = 4;
          ink.rr(c, 26, 26, 948, 648, 22);
          c.stroke();
          c.lineWidth = 2.4;
          ink.ell(c, WIN.cx, WIN.cy, WIN.rx + 26, WIN.ry + 26);
          c.stroke();
          for (const s of [-1, 1]) {
            ink.star(c, 500 + s * 408, 630, 10);
            c.fill();
            ink.star(c, 500 + s * 432, 604, 6);
            c.fill();
          }
        },
      }),
      0,
      0,
      z0 + 0.72 * DEPTH,
    ),
  );

  // title
  g.add(
    at(
      sheet({
        w: 8,
        h: 1,
        res: 2.6,
        draw(c) {
          c.fillStyle = P.deep;
          c.font = `800 84px ${P.font}`;
          c.textAlign = 'center';
          c.textBaseline = 'alphabetic';
          ink.spaced(c, S.stage.card.cover, 400, 80, 5, 740);
        },
      }),
      0,
      -2.62,
      z0 + 0.78 * DEPTH,
    ),
  );

  // single coffee beans scattered where the roses were (cells of the 3 x 3 bean picture)
  const beanSpots: [number, number, number, number][] = [
    [-4.2, 2.8, 0.6, 0.4], [-4.3, 1.3, 0.5, -0.5], [-4.25, -0.1, 0.62, 0.9], [-4.1, -1.5, 0.5, -0.3], [-4.15, -2.35, 0.58, 0.6],
    [-2.9, -2.45, 0.5, -0.8], [-2.1, -3.0, 0.44, 0.3], [2.2, -3.0, 0.5, -0.4], [3.0, -2.4, 0.55, 0.7], [4.15, -2.3, 0.56, -0.6],
    [4.3, -1.2, 0.5, 0.2], [4.2, 0.1, 0.62, -0.9], [4.25, 1.1, 0.5, 0.5],
  ];
  beanSpots.forEach(([x, y, size, rot], i) => {
    const cell = (i * 4) % 9;
    const bean = pictureSheet(art.beans, size, size, P.tagEdge, 2, [(cell % 3) / 3, Math.floor(cell / 3) / 3, 1 / 3, 1 / 3]);
    bean.rotation.z = rot;
    g.add(at(bean, x, y, z0 + 0.8 * DEPTH));
  });

  // the tag: the quote in medium letters and the verse small
  const tag = sheet({
    w: 3,
    h: 1.2,
    res: 3,
    edge: P.tagEdge,
    draw(c) {
      c.fillStyle = P.blush;
      ink.rr(c, 2, 2, 296, 116, 12);
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      ink.ell(c, 19, 60, 6.5);
      c.fill();
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = P.tagDash;
      c.lineWidth = 1.6;
      c.setLineDash([5, 4]);
      ink.rr(c, 34, 8, 256, 104, 8);
      c.stroke();
      c.setLineDash([]);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = P.deep;
      c.font = `italic 600 15px ${P.fontSans}`;
      const lines: string[] = [];
      let line = '';
      for (const w of S.stage.card.tagQuote.split(' ')) {
        const next = line ? `${line} ${w}` : w;
        if (c.measureText(next).width > 236 && line) {
          lines.push(line);
          line = w;
        } else line = next;
      }
      lines.push(line);
      lines.forEach((l, i) => c.fillText(l, 162, 34 + i * 20));
      c.fillStyle = P.tagInk;
      c.font = `600 10.5px ${P.fontSans}`;
      c.fillText(S.stage.card.tagVerse, 162, 98, 236);
    },
  });
  tag.rotation.z = -0.08;
  g.add(at(tag, 3.35, 2.75, z0 + 0.82 * DEPTH));
  return g;
}

// ---------------------------------------------------------------------------- the inside

/** What you see when the cover stands open: a sunny sky with trees, printed on the cover's underside. */
function buildCoverInside(): THREE.Group {
  return sheet({
    w: W,
    h: H,
    edge: P.edge,
    draw(c, w, h) {
      c.fillStyle = P.skyBack;
      c.fillRect(0, 0, w, h);
      c.fillStyle = P.skyBand;
      c.fillRect(0, 0, w, 120);
      c.fillStyle = P.skyMid;
      c.fillRect(0, 300, w, 120);
      c.fillStyle = P.skyWarm;
      c.fillRect(0, 420, w, 280);
      c.fillStyle = P.treeTop;
      for (const [x, y, r] of [[120, 470, 90], [300, 500, 70], [760, 460, 100], [920, 500, 70], [560, 510, 60]] as const) {
        ink.ell(c, x, y, r);
        c.fill();
        c.fillRect(x - 6, y, 12, 240);
      }
      // sun
      c.fillStyle = P.butter;
      ink.burst(c, 735, 170, 112, 62, 14);
      c.fill();
      c.fillStyle = P.sunCore;
      ink.ell(c, 735, 170, 52);
      c.fill();
      // clouds
      c.fillStyle = P.cloud;
      for (const [x, y, s] of [[230, 150, 1], [430, 90, 0.7]] as const) {
        for (const [dx, dy, r] of [[0, 0, 34], [38, 8, 28], [-38, 10, 26], [8, 14, 30]] as const) {
          ink.ell(c, x + dx * s, y + dy * s, r * s);
          c.fill();
        }
      }
      c.strokeStyle = P.foil;
      c.lineWidth = 3;
      ink.rr(c, 20, 20, 960, 660, 14);
      c.stroke();
    },
  });
}

/** The meadow strip at the back of the card (the front half holds the menu panel). */
function buildPage(): THREE.Group {
  return sheet({
    w: W,
    h: MEADOW,
    edge: P.edge,
    draw(c, w, h) {
      c.fillStyle = P.meadow;
      c.fillRect(0, 0, w, h);
      const r = rng(4);
      c.fillStyle = P.meadowDark;
      for (let i = 0; i < 26; i++) {
        ink.ell(c, r() * w, r() * h, 40 + r() * 50, 10 + r() * 12);
        c.fill();
      }
      for (let i = 0; i < 160; i++) {
        c.fillStyle = i % 5 ? P.meadowDot : P.white;
        ink.ell(c, r() * w, r() * h, i % 5 ? 4 : 3);
        c.fill();
      }
      c.strokeStyle = P.foil;
      c.lineWidth = 3;
      ink.rr(c, 20, 20, w - 40, h - 40, 14);
      c.stroke();
    },
  });
}

function bush(w: number, h: number, face: string, seed: number, n: number, edge: string): THREE.Group {
  return sheet({
    w,
    h,
    res: 1.4,
    edge,
    draw(c, dw, dh) {
      c.fillStyle = face;
      const gain = Math.min(dh * 0.46, dw * 0.13);
      c.beginPath();
      c.ellipse(dw / 2, dh, dw / 2 - dw * 0.1, dh - dw * 0.1, 0, Math.PI, 0);
      c.fill();
      const r = rng(seed);
      for (let i = 0; i <= n; i++) {
        const a = (Math.PI * i) / n;
        const rad = Math.min(gain, dw * 0.13 * (0.7 + r() * 0.5));
        ink.ell(c, dw / 2 - Math.cos(a) * (dw / 2 - rad - 3), dh - Math.sin(a) * (dh - rad - 3), rad);
        c.fill();
      }
      c.fillRect(dw * 0.08, dh - 6, dw * 0.84, 6);
    },
  });
}


/** The product picture as a paper cut-out sticker (white border) that is swapped without rebuilding. */
const PHOTO = 3.6;
function buildPhoto(): { group: THREE.Group; show(key: string): void } {
  const px = 520;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const c = canvas.getContext('2d');
  const tmp = document.createElement('canvas');
  tmp.width = tmp.height = px;
  const t = tmp.getContext('2d');
  if (!c || !t) throw new Error('2d canvas unavailable');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = paperSettings.anisotropy;
  let current = '';

  const paint = (img: HTMLImageElement): void => {
    const room = px - 44;
    const k = Math.min(room / img.naturalWidth, room / img.naturalHeight);
    const iw = img.naturalWidth * k;
    const ih = img.naturalHeight * k;
    const x = (px - iw) / 2;
    const y = (px - ih) / 2;
    t.clearRect(0, 0, px, px);
    t.globalCompositeOperation = 'source-over';
    t.drawImage(img, x, y, iw, ih);
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = P.white;
    t.fillRect(0, 0, px, px);
    c.clearRect(0, 0, px, px);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.drawImage(tmp, Math.cos(a) * 11, Math.sin(a) * 11);
    }
    c.drawImage(img, x, y, iw, ih);
    tex.needsUpdate = true;
  };

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(PHOTO, PHOTO),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide }),
  );
  face.position.y = PHOTO / 2;
  face.castShadow = true;
  face.receiveShadow = true;
  const group = new THREE.Group();
  group.add(face);
  return {
    group,
    show(key: string): void {
      if (key === current) return;
      current = key;
      void loadProductImage(key).then((img) => img && key === current && paint(img));
    },
  };
}

interface Popup {
  pivot: THREE.Group;
  from: number;
  to: number;
}

// ---------------------------------------------------------------------------- the whole card

export function createCard(art: CoverArt): Card {
  const root = new THREE.Group();
  const hingeY = H / 2;
  const lidZ = 0.34;

  // base: three stacked boards (the green-white-green edge) and the meadow page on top
  const slab = new THREE.Group();
  P.slab.forEach((col, i) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.08 * i, H - 0.08 * i, 0.12),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: 0.9 }),
    );
    m.position.z = -0.07 - i * 0.12;
    m.castShadow = true;
    m.receiveShadow = true;
    slab.add(m);
  });
  const page = at(buildPage(), 0, H / 2 - MEADOW / 2, 0.02);
  root.add(slab, page);

  // pop-ups standing from the meadow
  const popups: Popup[] = [];
  const addPopup = (obj: THREE.Object3D, x: number, y: number, z: number, from: number, to: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.add(obj);
    root.add(pivot);
    popups.push({ pivot, from, to });
  };
  // the pop-up layers stand almost against each other, like the paper stack of the original card
  const backBush = bush(9, 2.2, P.leafDark, 5, 13, P.rimDark);
  const midBush = bush(6.4, 1.2, P.leaf, 15, 11, P.rimMid);
  const frontBush = bush(3.4, 0.8, P.leafLight, 25, 8, P.rimLight);
  for (const [bushObj, h, fl] of [
    [backBush, 2.2, [[-3.2, 1.1, 0.24, P.pink], [-1.6, 0.7, 0.2, P.white], [2.6, 1.2, 0.18, P.white], [3.4, 0.7, 0.2, P.pink]]],
    [midBush, 1.2, [[0.4, 0.8, 0.2, P.pink], [-2.3, 0.45, 0.15, P.white]]],
    [frontBush, 0.8, [[-0.7, 0.45, 0.13, P.butter]]],
  ] as const) {
    bushObj.position.y = h / 2;
    for (const [x, y, sc, col] of fl) {
      const f = flower(sc, col, P.butter);
      f.position.set(x, y - h / 2, 0.05);
      bushObj.add(f);
    }
  }
  const edgeY = H / 2 - MEADOW; // front edge of the meadow strip
  addPopup(backBush, 0, edgeY + 1.5, 0.03, 0.32, 0.66);
  const photo = buildPhoto();
  addPopup(photo.group, 0.2, edgeY + 1.2, 0.04, 0.46, 0.84);
  addPopup(midBush, -1.1, edgeY + 0.9, 0.05, 0.4, 0.72);
  addPopup(frontBush, 2.5, edgeY + 0.6, 0.06, 0.5, 0.8);

  // cover: hinged on the far edge, outside layers on top, the sky printed underneath
  const hinge = new THREE.Group();
  hinge.position.set(0, hingeY, lidZ);
  const leaf = new THREE.Group();
  leaf.position.y = -hingeY;
  const outside = buildCoverOutside(art);
  const inside = buildCoverInside();
  inside.rotation.x = Math.PI; // faces down; its top ends up upward once the cover stands
  inside.position.z = -0.02;
  leaf.add(outside, inside);
  hinge.add(leaf);
  root.add(hinge);

  const menuSheet = createMenuSheet((p) => photo.show(p?.image ?? ''));
  root.add(menuSheet.group);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(W, H, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.z = 0.4;
  root.add(hit);

  const openRad = toRad(stage.card.coverOpenDeg);
  return {
    root,
    hit,
    setOpen(p: number): void {
      hinge.rotation.x = -openRad * window01(p, 0.0, 0.62);
      // folded flat toward the front of the card (under the cover), they swing up to stand
      for (const u of popups) u.pivot.rotation.x = Math.PI - (Math.PI / 2) * window01(p, u.from, u.to);
      menuSheet.setOpen(p);
    },
    setMenu: (menu) => menuSheet.setMenu(menu),
    tap(ray): SheetHit | 'card' {
      const hitSheet = menuSheet.tap(ray);
      if (hitSheet) return hitSheet;
      return ray.intersectObject(hit, false).length > 0 ? 'card' : null;
    },
    framePoints(mode, panel): THREE.Vector3[] {
      if (mode === 'closed') {
        const pts: THREE.Vector3[] = [];
        for (const x of [-W / 2, W / 2]) for (const y of [-H / 2, H / 2]) pts.push(new THREE.Vector3(x, y, -0.4), new THREE.Vector3(x, y, 1));
        return pts;
      }
      const pts = menuSheet.corners(mode === 'read' ? panel : undefined);
      if (mode === 'open') {
        for (const x of [-W / 2, W / 2]) pts.push(new THREE.Vector3(x, H / 2, H + 0.5), new THREE.Vector3(x, H / 2, 0));
      }
      return pts;
    },
  };
}
