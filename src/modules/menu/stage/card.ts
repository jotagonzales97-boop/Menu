import * as THREE from 'three';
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

// ---------------------------------------------------------------------------- small characters

function drawEggShell(c: CanvasRenderingContext2D, w: number, h: number, cap: boolean): void {
  c.beginPath();
  if (cap) {
    c.moveTo(w * 0.1, h * 0.9);
    for (let i = 0; i <= 8; i++) c.lineTo(w * (0.1 + i * 0.1), h * (i % 2 ? 0.98 : 0.78));
    c.bezierCurveTo(w * 0.86, h * 0.1, w * 0.14, h * 0.1, w * 0.1, h * 0.9);
  } else {
    c.moveTo(w * 0.08, h * 0.45);
    for (let i = 0; i <= 8; i++) c.lineTo(w * (0.08 + i * 0.105), h * (i % 2 ? 0.3 : 0.47));
    c.bezierCurveTo(w * 0.98, h * 0.98, w * 0.02, h * 0.98, w * 0.08, h * 0.45);
  }
  c.closePath();
  c.fillStyle = P.egg;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = P.eggDark;
  const r = rng(cap ? 4 : 8);
  for (let i = 0; i < 7; i++) {
    ink.ell(c, r() * w, (cap ? 0.35 : 0.55) * h + r() * h * 0.4, 5 + r() * 7);
    c.fill();
  }
  c.restore();
}

function drawChick(c: CanvasRenderingContext2D): void {
  // arms up
  c.fillStyle = P.chick;
  for (const s of [-1, 1]) {
    c.save();
    c.translate(80 + s * 56, 112);
    c.rotate(s * 0.45);
    ink.ell(c, 0, 0, 13, 32);
    c.fill();
    c.restore();
  }
  ink.ell(c, 80, 160, 50, 54);
  c.fill();
  c.fillStyle = P.chickBelly;
  ink.ell(c, 80, 172, 30, 34);
  c.fill();
  c.fillStyle = P.chick;
  ink.ell(c, 80, 98, 47, 43);
  c.fill();
  for (const [x, y, rot] of [[72, 54, -0.5], [80, 51, 0], [88, 54, 0.5]] as const) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    ink.ell(c, 0, 0, 4, 10);
    c.fill();
    c.restore();
  }
  c.strokeStyle = P.eye;
  c.lineWidth = 3.6;
  c.lineCap = 'round';
  for (const x of [62, 98]) {
    c.beginPath();
    c.arc(x, 96, 7, Math.PI * 1.12, Math.PI * 1.88);
    c.stroke();
  }
  c.fillStyle = P.cheek;
  c.globalAlpha = 0.75;
  for (const x of [48, 112]) {
    ink.ell(c, x, 108, 10, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = P.beak;
  c.beginPath();
  c.moveTo(72, 104);
  c.lineTo(88, 104);
  c.lineTo(80, 114);
  c.closePath();
  c.fill();
}

/** Nest with a chick hatching from an egg. Origin: centre of the nest. */
function chickScene(): THREE.Group {
  const g = new THREE.Group();
  const nw = 320;
  const nh = 160;
  const back = sheet({
    w: 3.2,
    h: 1.6,
    res: 2.2,
    edge: P.nestEdge,
    draw(c) {
      c.fillStyle = P.nestInside;
      ink.ell(c, nw / 2, nh * 0.34, nw * 0.47, nh * 0.24);
      c.fill();
    },
  });
  const front = sheet({
    w: 3.2,
    h: 1.6,
    res: 2.2,
    edge: P.nestEdge,
    draw(c) {
      c.beginPath();
      c.moveTo(nw * 0.03, nh * 0.36);
      c.quadraticCurveTo(nw * 0.5, nh * 0.58, nw * 0.97, nh * 0.36);
      c.bezierCurveTo(nw * 0.97, nh * 0.8, nw * 0.7, nh * 0.98, nw * 0.5, nh * 0.98);
      c.bezierCurveTo(nw * 0.3, nh * 0.98, nw * 0.03, nh * 0.8, nw * 0.03, nh * 0.36);
      c.fillStyle = P.nestBowl;
      c.fill();
      c.save();
      c.clip();
      c.lineCap = 'round';
      const r = rng(11);
      const cols = [P.strawLight, P.brown, P.strawMid];
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = cols[i % 3] ?? P.brown;
        c.lineWidth = 5 + r() * 3;
        const x = nw * (0.05 + r() * 0.9);
        const y = nh * (0.42 + r() * 0.5);
        const a = (r() - 0.5) * 1.1;
        c.beginPath();
        c.moveTo(x - Math.cos(a) * 16, y - Math.sin(a) * 16);
        c.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
        c.stroke();
      }
      c.restore();
      c.fillStyle = P.leafLight;
      for (const [fx, fy, rot] of [[0.12, 0.5, -0.5], [0.9, 0.52, 0.6], [0.3, 0.62, 0.2]] as const) {
        c.save();
        c.translate(nw * fx, nh * fy);
        c.rotate(rot);
        ink.ell(c, 0, 0, nw * 0.05, nw * 0.022);
        c.fill();
        c.restore();
      }
    },
  });
  const chick = sheet({ w: 1.6, h: 2.4, res: 2.8, edge: P.chickEdge, draw: drawChick });
  const eggFront = sheet({ w: 1.5, h: 1.2, res: 3, edge: P.white, draw: (c, w, h) => drawEggShell(c, w, h, false) });
  const cap = sheet({ w: 1, h: 0.8, res: 3.4, edge: P.white, draw: (c, w, h) => drawEggShell(c, w, h, true) });

  g.add(at(back, 0, 0, 0), at(front, 0, 0, 0.12), at(chick, 0, 1.45, 0.06), at(eggFront, 0, 0.4, 0.2), at(cap, 0.75, 2.95, 0.16));
  cap.rotation.z = -0.5;
  eggFront.scale.setScalar(1.2);
  chick.scale.setScalar(1.12);
  return g;
}

// ---------------------------------------------------------------------------- the cover (outside)

function buildCoverOutside(): THREE.Group {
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

  const nest = chickScene();
  g.add(at(nest, -0.1, -1.78 + 0.0, z0 + 0.2 * DEPTH));

  ring(P.leafLight, WIN.rx, WIN.ry, 42, 21, 6, 0.52, P.rimLight, 0.45);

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
      -3.24,
      z0 + 0.78 * DEPTH,
    ),
  );

  const flowers: [number, number, number, string][] = [
    [-4.1, 2.75, 0.3, P.pink],
    [-4.5, 2.2, 0.2, P.white],
    [4.2, -0.7, 0.26, P.white],
    [4.5, -0.1, 0.18, P.pink],
    [-4.3, -1, 0.2, P.butter],
  ];
  for (const [x, y, s, col] of flowers) g.add(at(flower(s, col, P.butter), x, y, z0 + 0.8 * DEPTH));

  const tag = sheet({
    w: 2.4,
    h: 1,
    res: 3,
    edge: P.tagEdge,
    draw(c) {
      c.fillStyle = P.blush;
      ink.rr(c, 2, 2, 236, 96, 10);
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      ink.ell(c, 18, 50, 6);
      c.fill();
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = P.tagDash;
      c.lineWidth = 1.6;
      c.setLineDash([5, 4]);
      ink.rr(c, 34, 10, 196, 80, 6);
      c.stroke();
      c.setLineDash([]);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = P.deep;
      c.font = `600 14px ${P.fontSans}`;
      ink.spaced(c, S.stage.card.tagTop, 46, 38, 1.4, 172);
      c.fillStyle = P.tagInk;
      c.font = `600 12px ${P.fontSans}`;
      ink.spaced(c, S.stage.card.tagBottom, 46, 64, 1.2, 172);
    },
  });
  tag.rotation.z = -0.1;
  g.add(at(tag, 3.75, 2.72, z0 + 0.82 * DEPTH));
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

export function createCard(): Card {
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
  const outside = buildCoverOutside();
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
