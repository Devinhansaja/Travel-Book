# Converts owner-supplied photos listed in data/local-media.json into web-sized WebP files
# (public/media/places/<place-id>/<n>.webp) and writes data/local-media.built.json for scripts/import.mjs.
# Usage: python scripts/local-media.py   (needs Pillow)
import glob, json, os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
manifest = json.load(open(os.path.join(ROOT, 'data', 'local-media.json'), encoding='utf8'))
files = sorted(glob.glob(os.path.join(ROOT, 'Image', '*.jp*g')))
built = {}
for place, items in manifest.items():
    if place.startswith('_'):
        continue
    out_dir = os.path.join(ROOT, 'public', 'media', 'places', place)
    os.makedirs(out_dir, exist_ok=True)
    built[place] = []
    for n, it in enumerate(items, 1):
        src = os.path.join(ROOT, 'Image', it['file']) if 'file' in it else files[it['src'] - 1]
        im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
        im.thumbnail((1600, 1600))
        name = f'{n}.webp'
        im.save(os.path.join(out_dir, name), 'WEBP', quality=80, method=6)
        built[place].append({'url': f'/media/places/{place}/{name}', 'file': os.path.basename(src),
                             'alt': it.get('alt', ''), 'cover': bool(it.get('cover')), 'w': im.width, 'h': im.height})
    print(place, len(items))
json.dump(built, open(os.path.join(ROOT, 'data', 'local-media.built.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
