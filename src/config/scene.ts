/**
 * Geometry of the menu entry scene. When the Blender render changes, update only
 * this file: the notebook hotspot follows the image because it is expressed in
 * percentages of the image box.
 */
export const scene = {
  /** Width / height of the render (portrait phone format). */
  aspectRatio: 9 / 16,
  /**
   * Notebook position over the image, in % of the image box. Projected from the Blender camera
   * (tools/blender) onto the open-book footprint, padded ~2% so it is easy to tap.
   */
  notebook: { x: 39.6, y: 71.4, width: 23.8, height: 8.9, rotateDeg: 13.4 },
} as const;
