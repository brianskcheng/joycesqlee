"""Make web-sized WebP copies of every project image and list them in data/images.json.

Run from the repo root after adding images:  python3 scripts/build-images.py
The originals stay untouched. Anything not in the list falls back to its original,
so images Joyce uploads in the editor show straight away, before this is run.
"""
import json, os
import io
from PIL import Image, ImageCms, ImageOps

Image.MAX_IMAGE_PIXELS = None
OUT = 'assets/img'
SIZES = {'s': 900, 'l': 2000}


def to_srgb(im):
    icc = im.info.get('icc_profile')
    if icc and im.mode in ('RGB', 'RGBA'):
        try:
            return ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'))
        except ImageCms.PyCMSError:
            pass
    return im


data = json.load(open('data/projects.json'))
srcs = []
for p in data['projects']:
    srcs += [p.get('thumbnail')] + [i.get('src') for i in p['images']]
srcs.append(data['about'].get('photo'))

manifest = {}
for src in dict.fromkeys(s for s in srcs if s and not s.startswith('http')):
    if not os.path.exists(src):
        print('missing', src)
        continue
    base = f'{OUT}/{os.path.basename(os.path.dirname(src))}/{os.path.splitext(os.path.basename(src))[0]}'
    im = Image.open(src)
    w, h = im.size
    if not all(os.path.exists(f'{base}-{k}.webp') for k in SIZES):
        os.makedirs(os.path.dirname(base), exist_ok=True)
        im = to_srgb(ImageOps.exif_transpose(im)).convert('RGBA')
        flat = Image.new('RGBA', im.size, 'white')
        flat.alpha_composite(im)
        flat = flat.convert('RGB')
        for k, size in SIZES.items():
            c = flat.copy()
            c.thumbnail((size, size * 2), Image.LANCZOS)
            c.save(f'{base}-{k}.webp', quality=70 if k == 'l' else 72, method=4)
    manifest[src] = {'b': base, 'w': w, 'h': h}

json.dump(manifest, open('data/images.json', 'w'), indent=0)
print(len(manifest), 'images')
