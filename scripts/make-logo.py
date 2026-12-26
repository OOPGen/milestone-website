"""Prepares the school's official logo (school-logo.webp) for the website.

Crops, resizes and makes the white background transparent. Nothing is redrawn.
  logo-full.webp   the whole emblem with the school name
  logo-tree.webp   the tree on its own, for small sizes where the lettering
                   would be unreadable (header, browser tab, app icon)
The slogan line is left out because it is cut off at the right in the source.
Run: python3 scripts/make-logo.py   (needs Pillow and numpy)
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
src = np.asarray(Image.open(ROOT / 'school-logo.webp').convert('RGB')).astype(float)


def cut_out(rgb):
    """Turn white into transparency, keeping every colour as it looks on white."""
    alpha = np.clip((255 - rgb.min(axis=2) - 10) / 90, 0, 1)
    safe = np.maximum(alpha, 1e-3)[..., None]
    colour = np.clip((rgb - 255 * (1 - safe)) / safe, 0, 255)
    return Image.fromarray(np.dstack([colour, alpha * 255]).round().astype('uint8'), 'RGBA')


def trim(im):
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())


box = trim(cut_out(src[60:810]))  # shown on a white panel, so it stays opaque and small
full = Image.new('RGBA', box.size, '#FFFFFF')
full.alpha_composite(box)
full.convert('RGB').resize((520, round(520 * full.height / full.width)), Image.LANCZOS).save(ROOT / 'public/img/logo-full.webp', quality=84, method=6)

# The lettering and the children are the only purple parts, so leave them out.
r, g, b = src[..., 0], src[..., 1], src[..., 2]
purple = (b > g + 25) & (r > g + 12)
grown = purple.copy()
for dy in range(-3, 4):
    for dx in range(-3, 4):
        grown |= np.roll(purple, (dy, dx), (0, 1))
tree = src.copy()
tree[grown] = 255
part = tree[180:715, 185:822]
tree = trim(cut_out(part))
tree.resize((round(140 * tree.width / tree.height), 140), Image.LANCZOS).save(ROOT / 'public/img/logo-tree.webp', quality=90, method=6)


def icon(size, fill):
    base = Image.new('RGBA', (size, size), '#FFFFFF')
    w = round(size * fill)
    mark = tree.resize((w, round(w * tree.height / tree.width)), Image.LANCZOS)
    base.alpha_composite(mark, ((size - w) // 2, (size - mark.height) // 2))
    return base.convert('RGB')


icon(192, .72).save(ROOT / 'public/app-icon-192.png', optimize=True)
icon(512, .72).save(ROOT / 'public/app-icon-512.png', optimize=True)
icon(64, .96).save(ROOT / 'public/favicon.png', optimize=True)
print(full.size, tree.size)
