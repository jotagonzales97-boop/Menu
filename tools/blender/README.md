# Blender scene (menu entry image)

`build_cafe.py` builds the cafe table scene headless and saves `cafeteria.blend` (git-ignored) in the output folder.

```powershell
# 1. one-time: download the Poly Haven (CC0) textures + HDRI used by the scene (~50 MB, git-ignored)
python tools/blender/fetch_assets.py

# 2. build the scene WITHOUT rendering (check the .blend, set the camera)
$env:NORENDER = "1"
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P tools/blender/build_cafe.py -- D:\Erick\MeGustaCafe draft

# 3. render (draft 540x960 | final 1080x1920); GPU=1 uses OPTIX/CUDA
Remove-Item Env:NORENDER; $env:GPU = "1"
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P tools/blender/build_cafe.py -- D:\Erick\MeGustaCafe draft
```

Env switches: `BOOK=1` (place the notebook; off by default), `CAM`/`AIM`/`LENS`/`SHIFT_X`/`SHIFT_Y`/`FSTOP`/`DOF` (camera), `NORENDER`, `GPU`, `SAMPLES`, `EXPOSURE` (default -0.4, AgX), `OUTNAME`, `VIEW=cam|top`, `HDRI_STRENGTH`, `HDRI_ROT`, `CAFE_ASSETS`.

## Conventions

- Design coordinates: `+x` = image right, the map wall is `y = 0`, camera side is `+y`, `z` up. The camera looks along -Y, which mirrors X, so every placement goes through `MX()`.
- Table, banquette and shelf positions live in the `layout` block; items on the table are placed with `tx(f)` / `ty(t)` relative to the table.
- Textures: `ph_mat(...)` builds a Principled material from a Poly Haven set (diff sRGB, arm/nor_gl Non-Color). Furniture uses box projection in object space (no UVs needed), walls/floor/lamp use UVs.
- Lights named `DIR_*` are the key / fill / rim set; practicals keep their own names.

## Poly Haven assets (all CC0)

| Surface | Asset id |
|---|---|
| Walls, ceiling | `white_stucco` |
| Floor | `dark_wooden_planks` |
| Table top, wall shelf | `smoked_walnut_veneer` |
| World map continents, wood rail | `natural_walnut_veneer` |
| Banquette velvet (repainted green) | `velour_velvet` |
| Banquette seat cushion | `leather_white` |
| Pendant lamp weave | `hessian_230` |
| World light + reflections | HDRI `comfy_cafe` |

## Textures for the web 3D stage

`python tools/blender/export_stage_textures.py` shrinks the Poly Haven textures above (512 px WebP, velvet repainted green) into `src/assets/stage/`. The web stage (`src/modules/menu/stage/`) rebuilds this same layout in three.js from `src/config/stage.ts`; the continent outlines are shared through `src/config/worldMap.ts`.
