"""Regenerate the Android launcher and splash assets (requires Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RES = Path(__file__).resolve().parents[1] / 'android/app/src/main/res'
CREAM = '#f6e9ca'
TEAL = '#17675e'
CORAL = '#ed704d'
SKIN = '#c68461'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def portrait(size=512, transparent=False):
    image = Image.new('RGBA', (size, size), (0, 0, 0, 0) if transparent else CORAL)
    draw = ImageDraw.Draw(image)
    s = size / 512
    def ellipse(coords, fill):
        draw.ellipse(tuple(int(c * s) for c in coords), fill=fill)
    def polygon(coords, fill):
        draw.polygon([(int(x * s), int(y * s)) for x, y in coords], fill=fill)
    if not transparent:
        ellipse((32, 32, 480, 480), TEAL)
    polygon([(115, 390), (170, 305), (340, 305), (397, 390)], '#77aa95')
    ellipse((138, 125, 374, 360), '#f0a45b')
    ellipse((171, 173, 341, 341), SKIN)
    polygon([(119, 228), (134, 165), (208, 114), (318, 122), (375, 171), (384, 244),
             (345, 225), (309, 174), (218, 173), (164, 218)], '#f0a45b')
    ellipse((202, 248, 220, 267), TEAL)
    ellipse((292, 248, 310, 267), TEAL)
    draw.arc(tuple(int(c * s) for c in (227, 257, 287, 305)), 8, 170, fill=TEAL, width=max(3, int(8*s)))
    return image


for path in RES.glob('mipmap-*/ic_launcher*.png'):
    old = Image.open(path)
    size = old.size[0]
    if 'foreground' in path.name:
        base = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
        art = portrait(320, transparent=True)
        base.alpha_composite(art, (96, 96))
    else:
        base = portrait()
        if 'round' in path.name:
            mask = Image.new('L', (512, 512), 0)
            ImageDraw.Draw(mask).ellipse((0, 0, 511, 511), fill=255)
            base.putalpha(mask)
    base.resize((size, size), Image.Resampling.LANCZOS).save(path)

for path in RES.glob('drawable*/splash.png'):
    old = Image.open(path)
    w, h = old.size
    image = Image.new('RGB', (w, h), CREAM)
    art_size = int(min(w, h) * 0.42)
    art = portrait().resize((art_size, art_size), Image.Resampling.LANCZOS)
    image.paste(art, ((w - art_size) // 2, (h - art_size) // 2 - int(0.07 * h)), art)
    draw = ImageDraw.Draw(image)
    try:
        font = ImageFont.truetype(FONT, max(18, int(min(w, h) * 0.075)))
    except OSError:
        font = ImageFont.load_default(size=max(18, int(min(w, h) * 0.075)))
    label = 'AWAS EMAK!'
    bbox = draw.textbbox((0, 0), label, font=font)
    draw.text(((w - (bbox[2] - bbox[0])) // 2, (h + art_size) // 2 - int(0.06 * h)), label, fill=TEAL, font=font)
    image.save(path)

(RES / 'values/ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#ed704d</color></resources>\n')
