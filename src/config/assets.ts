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
import productPlaceholder from '../assets/product/product-placeholder.svg';

export const assets = {
  scene: { background: sceneBackground },
  product: { placeholder: productPlaceholder },
  /** Small Poly Haven (CC0) textures for the 3D stage; made by tools/blender/export_stage_textures.py. */
  stage: { floorDiff: stageFloorDiff, floorNor: stageFloorNor, wallDiff: stageWallDiff, wallNor: stageWallNor, tableDiff: stageTableDiff, tableNor: stageTableNor, mapDiff: stageMapDiff, seatDiff: stageSeatDiff, velvetDiff: stageVelvetDiff, velvetNor: stageVelvetNor },
} as const;
