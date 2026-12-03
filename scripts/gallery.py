# Builds the Gallery page photos from Image/ using the captions in data/gallery.json.
# Writes public/media/gallery/<n>.webp (large), <n>-s.webp (thumbnail) and gallery.json for the page.
# Usage: python scripts/gallery.py   (needs Pillow)
import glob, json, os
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, 'data', 'gallery.json'), encoding='utf8'))
files = sorted(glob.glob(os.path.join(ROOT, 'Image', '*.jp*g')))
out = os.path.join(ROOT, 'public', 'media', 'gallery')
os.makedirs(out, exist_ok=True)
items = []
for it in cfg['items']:
    if it.get('hidden'):
        continue
    im = ImageOps.exif_transpose(Image.open(files[it['n'] - 1])).convert('RGB')
    big = im.copy(); big.thumbnail((1800, 1800)); big.save(os.path.join(out, f"{it['n']}.webp"), 'WEBP', quality=80, method=6)
    sm = im.copy(); sm.thumbnail((640, 640)); sm.save(os.path.join(out, f"{it['n']}-s.webp"), 'WEBP', quality=76, method=6)
    items.append({'src': f"/media/gallery/{it['n']}.webp", 'thumb': f"/media/gallery/{it['n']}-s.webp", 'w': sm.width, 'h': sm.height,
                  'caption': it['caption'], 'group': it['group'], 'place': it.get('place')})
json.dump({'groups': cfg['groups'], 'items': items}, open(os.path.join(out, 'gallery.json'), 'w', encoding='utf8'), ensure_ascii=False)
print(len(items), 'photos')
