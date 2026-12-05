# Builds the animated header logos from the owner's logo animation (public/media/brand/loader.gif):
#   logo-anim-light.webp  white text, transparent background  (header over the homepage photos)
#   logo-anim-dark.webp   navy text,  transparent background  (solid light header)
# The dark GIF background is removed by un-mixing each pixel from it; the icon keeps its own colours.
# Each plays once and holds on the full logo. Usage: python scripts/header-logo.py   (needs Pillow)
import os
from PIL import Image, ImageSequence

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.path.join(ROOT, 'public', 'media', 'brand')
BG = (12, 17, 27)          # GIF background
NAVY = (22, 59, 109)       # logo navy (same as logo.png)
ICON_BLUE = (22, 57, 107)  # icon square colour in the animation

src = Image.open(os.path.join(BRAND, 'loader.gif'))
frames = [f.convert('RGB') for f in ImageSequence.Iterator(src)]
durs = [f.info.get('duration', 30) for f in ImageSequence.Iterator(Image.open(os.path.join(BRAND, 'loader.gif')))]
W, H = frames[0].size
last = frames[-1]

# The icon is the block of blue columns on the left; everything right of it is the wordmark
blue_cols = [x for x in range(W) if any(sum(abs(a - b) for a, b in zip(last.getpixel((x, y)), ICON_BLUE)) < 30 for y in range(0, H, 2))]
split = max(c for c in blue_cols if c < W // 2) + 4
dist_ib = sum((a - b) ** 2 for a, b in zip(ICON_BLUE, BG)) ** .5

def unmix(f, text_rgb):
    out = Image.new('RGBA', f.size)
    px, po = f.load(), out.load()
    for y in range(H):
        for x in range(W):
            c = px[x, y]
            d = sum((a - b) ** 2 for a, b in zip(c, BG)) ** .5
            if d < 6:
                continue
            if x >= split:  # wordmark: white on dark -> text colour with coverage as alpha
                lum = (sum(c) / 3 - sum(BG) / 3) / (255 - sum(BG) / 3)
                a = max(0.0, min(1.0, lum * 1.08))
                po[x, y] = (*text_rgb, round(a * 255))
            else:           # icon: recover its colour and edge coverage against the background
                a = max(0.0, min(1.0, d / dist_ib))
                fg = tuple(max(0, min(255, round(b + (v - b) / a))) for v, b in zip(c, BG))
                po[x, y] = (*fg, round(a * 255))
    return out

# Crop to the area the logo ever occupies so it sits like the static logo in the header
bbox = None
for f in frames:
    m = Image.eval(f.convert('L'), lambda v: 255 if v > 30 else 0).getbbox()
    if m:
        bbox = m if bbox is None else (min(bbox[0], m[0]), min(bbox[1], m[1]), max(bbox[2], m[2]), max(bbox[3], m[3]))
bbox = (max(0, bbox[0] - 2), max(0, bbox[1] - 2), min(W, bbox[2] + 2), min(H, bbox[3] + 2))

for name, text in (('logo-anim-light.webp', (255, 255, 255)), ('logo-anim-dark.webp', NAVY)):
    # 96 px tall: twice the header's 42-48 px display height, sharp on high-density screens
    size = (round((bbox[2] - bbox[0]) * 96 / (bbox[3] - bbox[1])), 96)
    # Every second frame (~16 fps) keeps the motion smooth at half the file size
    keep = list(range(0, len(frames), 2))
    if keep[-1] != len(frames) - 1: keep.append(len(frames) - 1)
    d2 = [sum(durs[i:j]) for i, j in zip(keep, keep[1:] + [len(frames)])]
    out = [unmix(frames[i], text).crop(bbox).resize(size, Image.LANCZOS) for i in keep]
    out[0].save(os.path.join(BRAND, name), 'WEBP', save_all=True, append_images=out[1:], duration=d2, loop=1,
                quality=78, alpha_quality=80, method=6, minimize_size=True, kmax=len(out))
    print(name, out[0].size, os.path.getsize(os.path.join(BRAND, name)), 'bytes')
print('split', split, 'bbox', bbox)
