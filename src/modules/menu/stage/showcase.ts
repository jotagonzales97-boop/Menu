import * as THREE from 'three';
import { productImage } from '@/config/assets';
import { stage } from '@/config/stage';
import { paperSettings } from './paper';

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

  /** One product standing with its feet on `base`, centred on `cx`, at most `maxW` x `maxH` big, over a contact shadow. */
  const stand = (c: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, base: number, maxW: number, maxH: number): void => {
    const k = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    c.save();
    c.translate(cx, base);
    c.scale(1, 0.22);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.55);
    g.addColorStop(0, SC.shadow);
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, w * 0.55, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.drawImage(img, cx - w / 2, base - h, w, h);
  };

  const draw = (images: HTMLImageElement[]): void => {
    const c = ctx;
    c.clearRect(0, 0, canvas.width, canvas.height);
    const W = canvas.width;
    const H = canvas.height;
    const usable = W * (1 - SC.side * 2);
    if (images.length <= SC.oneRowMax) {
      const slot = usable / images.length;
      images.forEach((img, i) => stand(c, img, W * SC.side + slot * (i + 0.5), H * SC.oneRow.base, slot * 0.94, H * SC.oneRow.maxH));
      return;
    }
    // many products: the back row stands higher on the table, the front row lower and drawn after it
    const back = Math.ceil(images.length / 2);
    const rows = [images.slice(0, back), images.slice(back)];
    rows.forEach((row, r) => {
      const slot = usable / Math.max(1, row.length);
      row.forEach((img, i) => stand(c, img, W * SC.side + slot * (i + 0.5), H * (r === 0 ? SC.twoRows.back : SC.twoRows.front), slot * 0.94, H * SC.twoRows.maxH));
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
