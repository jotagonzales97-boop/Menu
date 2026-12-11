/**
 * Every image/icon the UI uses. Imported through Vite so files get hashed names
 * and long-term cache. Swap a file (same name) or change the import to replace art.
 *
 * `scene` is the Blender render shown as the menu entry; the notebook position on
 * top of it is configured in ./scene.ts.
 */
import sceneBackground from '../assets/scene/scene-placeholder.svg';
import productPlaceholder from '../assets/product/product-placeholder.svg';

export const assets = {
  scene: { background: sceneBackground },
  product: { placeholder: productPlaceholder },
} as const;
