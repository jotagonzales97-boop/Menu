#!/usr/bin/env python3
"""Downloads the Poly Haven (CC0) assets used by build_cafe.py into ./assets/polyhaven.

    python tools/blender/fetch_assets.py

Standard library only. Files already present are skipped, so it is safe to re-run.
The assets folder is git-ignored: this manifest is what makes the scene reproducible.
"""
import json
import os
import sys
import urllib.request

API = "https://api.polyhaven.com"
UA = {"User-Agent": "megustacafe-blender-scene/1.0"}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "polyhaven")

# id -> (resolution, what it is used for)
TEXTURES = {
    "natural_walnut_veneer": ("2k", "table top"),
    "smoked_walnut_veneer": ("2k", "world map continents, wood rail"),
    "velour_velvet": ("2k", "green banquette back"),
    "leather_white": ("1k", "cream seat cushion"),
    "hessian_230": ("2k", "wicker/jute pendant lamp"),
    "white_stucco": ("1k", "white walls and ceiling"),
    "dark_wooden_planks": ("1k", "floor"),
}
HDRIS = {"comfy_cafe": ("2k", "ambient light and reflections")}

MAPS = {"Diffuse": "diff", "arm": "arm", "nor_gl": "nor_gl", "Displacement": "disp"}


def get_json(path):
    with urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=30) as r:
        return json.load(r)


def fetch(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        print("  have", os.path.basename(dest))
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(dest, "wb") as f:
        f.write(r.read())
    print("  got ", os.path.basename(dest))


def pick(entry, res, fmts):
    for rr in [res, "2k", "1k"]:
        for fmt in fmts:
            if rr in entry and fmt in entry[rr]:
                return rr, fmt, entry[rr][fmt]["url"]
    return None


def main():
    for aid, (res, _) in TEXTURES.items():
        print(aid, res)
        files = get_json(f"/files/{aid}")
        for api_name, suffix in MAPS.items():
            if api_name not in files:
                continue
            got = pick(files[api_name], res, ["jpg", "png"])
            if got:
                rr, fmt, url = got
                fetch(url, os.path.join(OUT, aid, f"{aid}_{suffix}_{rr}.{fmt}"))
    for aid, (res, _) in HDRIS.items():
        print(aid, res)
        got = pick(get_json(f"/files/{aid}")["hdri"], res, ["hdr", "exr"])
        if not got:
            sys.exit(f"no HDRI file for {aid}")
        rr, fmt, url = got
        fetch(url, os.path.join(OUT, aid, f"{aid}_{rr}.{fmt}"))


if __name__ == "__main__":
    main()
