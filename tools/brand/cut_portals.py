"""
Cuts the colonial portals of the home page out of their green ground and writes them, clear, to src/assets/portals.

    python tools/brand/cut_portals.py <folder with the pictures as they came>

Prints, for each one, its shape and where the photo goes inside it, as shares of the cut picture: those numbers are
in src/config/portals.ts. The pictures as they came are in design/portales/ (local, not in git).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parents[2] / 'src' / 'assets' / 'portals'

# height: of the file, about twice the size on a wide screen. photo: left, top, right, bottom in the picture as it came,
# a little larger than the opening so that its edge hides behind the stone. gamma: over 1 darkens (lime on a white page).
PORTALS = {
    'barroco': {'height': 1100, 'photo': (300, 772, 726, 1484), 'gamma': 1.0},
    'clasico': {'height': 900, 'photo': (331, 447, 844, 1300), 'gamma': 1.0},
    'libertad': {'height': 900, 'photo': (368, 420, 886, 1229), 'gamma': 1.0},
    'recoleta': {'height': 860, 'photo': (250, 165, 1004, 1222), 'gamma': 1.35},
}
# how much greener than the other two channels: up to the first it is stone, from the second on it is ground
KEY = (24, 150)


def cut(source: Path, name: str, height: int, photo: tuple, gamma: float) -> None:
    rgb = np.asarray(Image.open(source).convert('RGB')).astype(np.float32)
    rest = np.maximum(rgb[..., 0], rgb[..., 2])
    alpha = 1 - np.clip((rgb[..., 1] - rest - KEY[0]) / (KEY[1] - KEY[0]), 0, 1)
    # one pixel in: the rim of the stone is mixed with the ground
    mask = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    alpha = np.minimum(alpha, np.asarray(mask) / 255)
    # no green light on the stone
    rgb[..., 1] = np.minimum(rgb[..., 1], (rgb[..., 0] + rgb[..., 2]) / 2 + 6)
    rgb = 255 * (rgb / 255) ** gamma
    solid = alpha > 0.5
    rows, cols = np.where(solid.sum(1) > 8)[0], np.where(solid.sum(0) > 8)[0]
    x0, x1, y0, y1 = cols[0], cols[-1] + 1, rows[0], rows[-1] + 1
    # clear pixels take the colour of the stone, so that shrinking does not bring the ground back
    rgb[alpha == 0] = rgb[solid].mean(0)
    picture = Image.fromarray(np.dstack([rgb, alpha * 255]).round().clip(0, 255).astype(np.uint8)).crop((x0, y0, x1, y1))
    w, h = picture.size
    picture = picture.resize((round(w * height / h), height), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / f'{name}.webp'
    picture.save(target, quality=66, alpha_quality=85, method=6)
    left, top, right, bottom = photo
    share = [round(float(v), 4) for v in ((left - x0) / w, (top - y0) / h, (right - left) / w, (bottom - top) / h)]
    print(f'{name}: size {picture.size}, shape {w / h:.4f}, photo {share}, {target.stat().st_size // 1024} KB')


if __name__ == '__main__':
    for key, options in PORTALS.items():
        cut(Path(sys.argv[1]) / f'{key}.png', key, **options)
