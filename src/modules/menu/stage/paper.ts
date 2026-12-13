import * as THREE from 'three';
import { stage } from '@/config/stage';

/**
 * Paper layers. Every piece of the card is a thin sheet whose picture is PAINTED WITH CODE on a
 * canvas (ellipses, curves, text) at run time: no image files. The canvas becomes the texture of a
 * plane; where the canvas is transparent the plane is cut out, so layers stacked a few millimetres
 * apart show the real depth and shadows of paper.
 */

/** Drawing space: 100 design pixels per card unit, whatever the real canvas resolution is. */
export const PX = 100;
const MAX_CANVAS = 2048;

export interface SheetOptions {
  /** Size in card units. */
  w: number;
  h: number;
  /** Extra pixel density (1 = 100 px per unit). */
  res?: number;
  /** Paint in design pixels: (0, 0) is the top-left corner, (w * 100, h * 100) the bottom-right. */
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void;
  roughness?: number;
  /** Colour of the paper's cut edge; leave out for a sheet without visible thickness. */
  edge?: string;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasOf(pxW: number, pxH: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  return [canvas, ctx];
}

function textureOf(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Shared by every sheet, set once by the world from the renderer's capabilities. */
export const paperSettings = { anisotropy: 4 };

/** A paper sheet centred on its own origin, facing +z. */
export function sheet(o: SheetOptions): THREE.Group {
  const res = o.res ?? 1;
  const dw = o.w * PX;
  const dh = o.h * PX;
  const k = Math.min(res, MAX_CANVAS / Math.max(dw, dh));
  const [canvas, ctx] = canvasOf(Math.max(2, Math.round(dw * k)), Math.max(2, Math.round(dh * k)));
  ctx.scale(k, k);
  o.draw(ctx, dw, dh);

  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(o.w, o.h);
  const mat = new THREE.MeshStandardMaterial({
    map: textureOf(canvas, paperSettings.anisotropy),
    roughness: o.roughness ?? 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    alphaToCoverage: true,
  });
  const face = new THREE.Mesh(geo, mat);
  face.castShadow = true;
  face.receiveShadow = true;
  group.add(face);

  if (o.edge) {
    // The cut edge: the same outline filled with one colour, tucked just behind the face.
    const [small, sctx] = canvasOf(Math.max(2, canvas.width >> 1), Math.max(2, canvas.height >> 1));
    sctx.drawImage(canvas, 0, 0, small.width, small.height);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = o.edge;
    sctx.fillRect(0, 0, small.width, small.height);
    const emat = new THREE.MeshStandardMaterial({
      map: textureOf(small, 1),
      roughness: 0.95,
      side: THREE.DoubleSide,
      alphaTest: 0.5,
      alphaToCoverage: true,
    });
    for (const z of [-0.025, -0.05]) {
      const e = new THREE.Mesh(geo, emat);
      e.position.z = z;
      e.castShadow = true;
      group.add(e);
    }
  }
  return group;
}

// ---------------------------------------------------------------------------- drawing helpers

/** Fills the rectangle with a picture scaled to cover it (centred, cropped); `fallback` colour if it is missing. */
export function paintCover(c: CanvasRenderingContext2D, img: HTMLImageElement | null, w: number, h: number, fallback: string): void {
  c.fillStyle = fallback;
  c.fillRect(0, 0, w, h);
  if (!img) return;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
}

export const ink = {
  ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx): void {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  },
  rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  },
  star(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 ? r * 0.3 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  },
  burst(c: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number, n: number): void {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n;
      const r = i % 2 ? inner : outer;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
  },
  /** Text with letter spacing, centred on x, shrunk to fit `maxWidth`. */
  spaced(c: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number, maxWidth = Infinity): void {
    const chars = [...text];
    const widths = chars.map((ch) => c.measureText(ch).width);
    const total = widths.reduce((s, v) => s + v, 0) + spacing * (chars.length - 1);
    const scale = Math.min(1, maxWidth / total);
    c.save();
    c.translate(x, y);
    c.scale(scale, 1);
    const align = c.textAlign;
    c.textAlign = 'left';
    let cx = align === 'center' ? -total / 2 : 0;
    chars.forEach((ch, i) => {
      c.fillText(ch, cx, 0);
      cx += (widths[i] ?? 0) + spacing;
    });
    c.textAlign = align;
    c.restore();
  },
};

/**
 * A cut-out ring of puffy leaves: a full sheet with an elliptical window, scalloped around the edge.
 * Stacking three of these at different heights makes the window look like a small forest.
 */
export function leafRing(o: {
  face: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  puff: number;
  n: number;
  seed: number;
  edge: string;
  spread?: number;
}): THREE.Group {
  return sheet({
    w: 10,
    h: 7,
    edge: o.edge,
    draw(c, w, h) {
      c.fillStyle = o.face;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out';
      ink.ell(c, o.cx, o.cy, o.rx, o.ry);
      c.fill();
      c.globalCompositeOperation = 'source-over';
      const r = rng(o.seed);
      const spread = o.spread ?? 0.3;
      for (let i = 0; i < o.n; i++) {
        const a = ((i + r() * 0.4) / o.n) * Math.PI * 2;
        const rad = o.puff * (0.8 + r() * 0.5);
        ink.ell(c, o.cx + Math.cos(a) * (o.rx + rad * spread), o.cy + Math.sin(a) * (o.ry + rad * spread), rad);
        c.fill();
      }
    },
  });
}

/** A five-petal paper flower. */
export function flower(size: number, petal: string, centre: string): THREE.Group {
  return sheet({
    w: size * 2.2,
    h: size * 2.2,
    res: 4,
    edge: stage.paper.white,
    draw(c, w, h) {
      c.fillStyle = petal;
      for (let i = 0; i < 5; i++) {
        ink.ell(c, w / 2 + Math.cos(i * 1.2566 - 1.57) * size * 52, h / 2 + Math.sin(i * 1.2566 - 1.57) * size * 52, size * 44);
        c.fill();
      }
      c.fillStyle = centre;
      ink.ell(c, w / 2, h / 2, size * 26);
      c.fill();
    },
  });
}
