import { relief as R } from '@/config/relief';
import { bevelLight } from '@/core/relief/bevel';
import { useEffect, useRef } from 'preact/hooks';

/** Writes `text` on the canvas as thick letters with a rounded face, casting a shadow on what is behind. */
function carve(canvas: HTMLCanvasElement, text: string, room: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const css = getComputedStyle(canvas);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const font = (px: number) => `${px}px ${css.fontFamily}`;
  let size = parseFloat(css.fontSize) * ratio;
  ctx.font = font(size);
  // shrinks until it fits its column, shadow included
  size = Math.min(size, (size * room * ratio) / (ctx.measureText(text).width + size * 0.6));
  ctx.font = font(size);
  const width = Math.ceil(ctx.measureText(text).width + size * 0.6);
  const height = Math.ceil(size * 1.5);
  const left = Math.round(size * 0.3);
  const base = Math.round(size * 1.05);
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width / ratio}px`;
  canvas.style.height = `${height / ratio}px`;

  // the face, shaded on its own canvas
  const face = document.createElement('canvas');
  face.width = width;
  face.height = height;
  const pen = face.getContext('2d', { willReadFrequently: true })!;
  pen.font = font(size);
  pen.fillStyle = css.color;
  pen.fillText(text, left, base);
  const image = pen.getImageData(0, 0, width, height);
  const px = image.data;
  const alpha = new Uint8ClampedArray(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3]!;
  const light = bevelLight(alpha, width, height, Math.max(1, size * R.rim), R.light.x, R.light.y);
  const side = document.createElement('canvas');
  side.width = width;
  side.height = height;
  const under = side.getContext('2d')!;
  const dark = new ImageData(new Uint8ClampedArray(px), width, height);
  for (let i = 0; i < alpha.length; i++) {
    const l = light[i]!;
    for (let c = 0; c < 3; c++) {
      const v = px[i * 4 + c]!;
      dark.data[i * 4 + c] = v * R.side;
      px[i * 4 + c] = l > 0 ? v + (255 - v) * l * R.highlight : v * (1 + l * R.shade);
    }
  }
  pen.putImageData(image, 0, 0);
  under.putImageData(dark, 0, 0);

  ctx.clearRect(0, 0, width, height);
  // only the shadow lands on the canvas: the letters that cast it are drawn outside it
  ctx.shadowColor = css.outlineColor;
  ctx.fillStyle = css.color;
  ctx.font = font(size);
  for (const s of R.shadows) {
    ctx.shadowOffsetX = width * 2 + s.x * size;
    ctx.shadowOffsetY = s.y * size;
    ctx.shadowBlur = s.blur * size;
    ctx.fillText(text, left - width * 2, base);
  }
  ctx.shadowColor = 'transparent';
  const slant = -R.light.x / R.light.y;
  for (let d = Math.round(size * R.depth); d > 0; d--) ctx.drawImage(side, -d * slant, d);
  ctx.drawImage(face, 0, 0);
}

export function Relief({ text, cls }: { text: string; cls: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const column = canvas.parentElement!;
    let width = 0;
    let alive = true;
    const draw = () => {
      if (!alive || !column.clientWidth) return;
      width = column.clientWidth;
      carve(canvas, text, width);
    };
    // the headline font must be there before the letters are measured
    void document.fonts.load(`40px ${getComputedStyle(canvas).fontFamily}`).then(draw, draw);
    const watch = new ResizeObserver(() => column.clientWidth !== width && draw());
    watch.observe(column);
    return () => {
      alive = false;
      watch.disconnect();
    };
  }, [text]);
  return <canvas ref={ref} class={cls} aria-hidden="true" />;
}
