/**
 * Every image/icon the UI uses. Imported through Vite so files get hashed names
 * and long-term cache. Swap a file (same name) or change the import to replace art.
 *
 * `scene` is the Blender render shown as the menu entry; the notebook position on
 * top of it is configured in ./scene.ts.
 */
import sceneBackground from '../assets/scene/scene-cafe.webp';
import stageFloorDiff from '../assets/stage/floor-diff.webp';
import stageFloorNor from '../assets/stage/floor-nor.webp';
import stageWallDiff from '../assets/stage/wall-diff.webp';
import stageWallNor from '../assets/stage/wall-nor.webp';
import stageTableDiff from '../assets/stage/table-diff.webp';
import stageTableNor from '../assets/stage/table-nor.webp';
import stageMapDiff from '../assets/stage/map-diff.webp';
import stageSeatDiff from '../assets/stage/seat-diff.webp';
import stageVelvetDiff from '../assets/stage/velvet-diff.webp';
import stageVelvetNor from '../assets/stage/velvet-nor.webp';
import brandLogo from '../assets/brand/logo.webp';
import brandBackdrop from '../assets/brand/backdrop.webp';
import brandTable from '../assets/brand/table.webp';
import brandPlants from '../assets/brand/plants.webp';
import brandBeans from '../assets/brand/beans.webp';
import productPlaceholder from '../assets/product/product-placeholder.svg';
import photoEspresso from '../assets/product/espresso.webp';
import photoLatte from '../assets/product/latte.webp';
import photoCapuchino from '../assets/product/capuchino.webp';
import photoMocaccino from '../assets/product/mocaccino.webp';
import photoHelado from '../assets/product/helado.webp';

export const assets = {
  scene: { background: sceneBackground },
  /** Logo (transparent) and the coffee-bean pattern printed on the card cover. */
  brand: { logo: brandLogo, beans: brandBeans, backdrop: brandBackdrop, table: brandTable, plants: brandPlants },
  /** Payment QR image (a real one goes here when the cafe has it); empty = not configured yet. */
  payment: { qr: '' as string },
  product: {
    placeholder: productPlaceholder,
    /** Menu photos by the key used in `image` of src/content/menu.json (transparent cut-outs from the owner's menu). */
    photos: { espresso: photoEspresso, latte: photoLatte, capuchino: photoCapuchino, mocaccino: photoMocaccino, helado: photoHelado } as Record<string, string>,
  },
  /** Small Poly Haven (CC0) textures for the 3D stage; made by tools/blender/export_stage_textures.py. */
  stage: { floorDiff: stageFloorDiff, floorNor: stageFloorNor, wallDiff: stageWallDiff, wallNor: stageWallNor, tableDiff: stageTableDiff, tableNor: stageTableNor, mapDiff: stageMapDiff, seatDiff: stageSeatDiff, velvetDiff: stageVelvetDiff, velvetNor: stageVelvetNor },
} as const;

/** Picture for a menu product: a bundled photo key, a full URL, or the placeholder when empty. */
export const productImage = (key: string): string => assets.product.photos[key] ?? (key || assets.product.placeholder);
