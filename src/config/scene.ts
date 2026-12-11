/**
 * Geometry of the menu entry scene. When the Blender render changes, update only
 * this file: the notebook hotspot follows the image because it is expressed in
 * percentages of the image box.
 */
export const scene = {
  /** Width / height of the render (portrait phone format). */
  aspectRatio: 9 / 16,
  /** Notebook position over the image, in % of the image box. */
  notebook: { x: 31, y: 66, width: 36, height: 17, rotateDeg: -5 },
} as const;
