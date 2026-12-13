import * as THREE from 'three';
import { productImage } from '@/config/assets';
import { stage } from '@/config/stage';
import { ink, paperSettings } from './paper';

const P = stage.paper;
const SC = stage.card.showcase;

/** Loads a product picture; resolves null when it fails so the showcase just skips it. */
export function loadProductImage(key: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = productImage(key);
  });
}

/** Grid with the biggest square cells that fit `n` pictures in a box. */
export function bestGrid(n: number, w: number, h: number): { cols: number; rows: number; cell: number } {
  let best = { cols: 1, rows: Math.max(1, n), cell: 0 };
  for (let cols = 1; cols <= Math.max(1, n); cols++) {
    const rows = Math.ceil(n / cols);
    const cell = Math.min(w / cols, h / rows);
    if (cell > best.cell) best = { cols, rows, cell };
  }
  return best;
}

export interface Showcase {
  mesh: THREE.Mesh;
  /** Shows these pictures (product image keys) as paper prints on the standing page; none hides it. */
  set(keys: string[]): Promise<void>;
}

/** The standing page of the card shows the photos of what is in the cart: only the photos, as paper prints. */
export function createShowcase(): Showcase {
  const canvas = document.createElement('canvas');
  canvas.width = SC.canvasW;
  canvas.height = SC.canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = paperSettings.anisotropy;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(stage.card.width, stage.card.height), mat);
  mesh.receiveShadow = true;
  mesh.visible = false;
  let latest = 0;

  const draw = (images: HTMLImageElement[]): void => {
    const c = ctx;
    c.clearRect(0, 0, canvas.width, canvas.height);
    const a = SC.area;
    const { cols, rows, cell } = bestGrid(images.length, a.w, a.h);
    const size = cell * SC.fill;
    const x0 = a.x + (a.w - cols * cell) / 2;
    const y0 = a.y + (a.h - rows * cell) / 2;
    images.forEach((img, i) => {
      // the last row is centred when it is not full
      const inRow = i >= (rows - 1) * cols ? images.length - (rows - 1) * cols : cols;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = x0 + (cols - inRow) * (cell / 2) + col * cell + cell / 2;
      const cy = y0 + row * cell + cell / 2;
      c.save();
      c.translate(cx, cy);
      c.rotate(((i % 3) - 1) * SC.tilt);
      c.fillStyle = P.white;
      ink.rr(c, -size / 2, -size / 2, size, size, size * 0.07);
      c.fill();
      c.strokeStyle = P.edge;
      c.lineWidth = Math.max(2, size * 0.02);
      c.stroke();
      const inner = size * 0.86;
      const k = Math.min(inner / img.naturalWidth, inner / img.naturalHeight);
      c.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
      c.restore();
    });
  };

  return {
    mesh,
    async set(keys) {
      const mine = ++latest;
      if (keys.length === 0) {
        mesh.visible = false;
        return;
      }
      const loaded = (await Promise.all(keys.map(loadProductImage))).filter((i): i is HTMLImageElement => i !== null);
      if (mine !== latest) return;
      mesh.visible = loaded.length > 0;
      if (loaded.length === 0) return;
      draw(loaded);
      tex.needsUpdate = true;
    },
  };
}
