"""Builds the responsive photo set in public/img/ from the school's originals.

Only crops and resizes: no retouching, no colour changes.
Run:  python3 scripts/optimise-photos.py   (needs Pillow)

To swap a photograph, replace the file in photography/ (same name) and re-run.
"""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'photography'), os.path.join(ROOT, 'public', 'img')
# output name -> (original, crop box as left, top, right, bottom, or None)
PHOTOS = {
    'pupils-tracksuits': ('campus-hero.webp', (0, 0, 1280, 868)),
    'pupil-blazer':      ('campus-play-2.webp', (0, 340, 720, 1240)),
    'friends':           ('campus-play.webp', (470, 260, 870, 793)),
    'playground':        ('campus-play-2.webp', None),
    'pupils-blazers':    ('campus-play.webp', None),
    'pupils-jerseys':    ('campus-children-3.webp', None),
    'pupils-jerseys-2':  ('campus-children-2.webp', None),
    'pupils-jackets':    ('campus-children-1.webp', None),
    'team-navy':         ('staff-2.webp', None),
    'team-red':          ('staff.webp', None),
}
manifest = {}
for name, (src, box) in PHOTOS.items():
    im = Image.open(os.path.join(SRC, src)).convert('RGB')
    if box: im = im.crop(box)
    widths = [w for w in (480, 800, 1080) if w < im.width * .95] + [im.width]
    for w in widths:
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, f'{name}-{w}.webp'), quality=76, method=6)
    manifest[name] = {'width': im.width, 'height': im.height, 'widths': widths}
json.dump(manifest, open(os.path.join(ROOT, 'src', 'content', 'photos.json'), 'w'), indent=2)
