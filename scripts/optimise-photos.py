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
    'playground':        ('campus-play-2.webp', None),
    'pupils-blazers':    ('campus-play.webp', None),
    'pupils-jerseys':    ('campus-children-3.webp', None),
    'pupils-jerseys-2':  ('campus-children-2.webp', None),
    'pupils-jackets':    ('campus-children-1.webp', None),
    'team-navy':         ('staff-2.webp', None),
    'team-red':          ('staff.webp', None),
    # Closer crops for page layouts, so the gate banner does not repeat.
    'stone-1':           ('campus-children-1.webp', (140, 300, 390, 620)),
    'stone-2':           ('campus-hero.webp', (555, 215, 815, 695)),
    'stone-3':           ('campus-play-2.webp', (170, 430, 590, 1250)),
    'row-tracksuits':    ('campus-hero.webp', (60, 190, 1240, 770)),
    'row-jerseys':       ('campus-children-3.webp', (0, 235, 1080, 810)),
    'row-blazers':       ('campus-play.webp', (40, 215, 960, 785)),
    'close-jerseys':     ('campus-children-2.webp', (90, 270, 720, 690)),
    'close-tartan':      ('campus-children-1.webp', (380, 260, 900, 780)),
    'close-trio':        ('campus-hero.webp', (90, 215, 490, 467)),
    'close-hat':         ('campus-children-3.webp', (400, 330, 720, 760)),
    'close-team':        ('staff.webp', (110, 370, 770, 860)),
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
