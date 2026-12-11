"""Shrinks the Poly Haven textures (CC0) used by the Blender scene into small WebP files for the web 3D stage.

Run from the project root:  python tools/blender/export_stage_textures.py
Input : tools/blender/assets/polyhaven/<id>/<id>_<map>_<res>.jpg   (git-ignored, see fetch_assets.py)
Output: src/assets/stage/*.webp   (512 px, committed; they are bundled and precached by the PWA)
"""
import glob
import os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "tools", "blender", "assets", "polyhaven")
OUT = os.path.join(ROOT, "src", "assets", "stage")
SIZE = 512
os.makedirs(OUT, exist_ok=True)


def find(asset, kind):
    hits = sorted(glob.glob(os.path.join(SRC, asset, f"{asset}_{kind}_*.jpg")))
    if not hits:
        raise SystemExit(f"missing {asset} {kind}")
    return hits[0]


def save(img, name, q=80):
    img = img.resize((SIZE, SIZE), Image.LANCZOS)
    path = os.path.join(OUT, name)
    img.save(path, "WEBP", quality=q, method=6)
    print(f"{name}: {os.path.getsize(path) / 1024:.0f} KB")


def plain(asset, kind, name, q=80):
    save(Image.open(find(asset, kind)).convert("RGB"), name, q)


plain("dark_wooden_planks", "diff", "floor-diff.webp")
plain("dark_wooden_planks", "nor_gl", "floor-nor.webp", 70)
plain("white_stucco", "diff", "wall-diff.webp", 75)
plain("white_stucco", "nor_gl", "wall-nor.webp", 70)
plain("smoked_walnut_veneer", "diff", "table-diff.webp")
plain("smoked_walnut_veneer", "nor_gl", "table-nor.webp", 70)
plain("natural_walnut_veneer", "diff", "map-diff.webp")
plain("leather_white", "diff", "seat-diff.webp", 75)

# Velvet: keep the pile's luminance, repaint it green (same trick as the Blender material).
vel = ImageOps.grayscale(Image.open(find("velour_velvet", "diff")).convert("RGB"))
vel = ImageOps.autocontrast(vel, cutoff=1)
green = ImageOps.colorize(vel, black=(10, 28, 12), white=(130, 178, 70))
save(green, "velvet-diff.webp", 80)
plain("velour_velvet", "nor_gl", "velvet-nor.webp", 70)
