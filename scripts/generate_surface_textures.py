"""Generate deterministic, seamless, lightweight surface textures for the 3D street."""
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 512
rng = np.random.default_rng(41)
out = Path(__file__).resolve().parent.parent / 'public' / 'textures'
out.mkdir(parents=True, exist_ok=True)


def noise(scale):
    small = rng.integers(0, 256, (scale, scale), dtype=np.uint8)
    return np.asarray(Image.fromarray(small).resize((SIZE, SIZE), Image.Resampling.BICUBIC), dtype=np.float32) / 255 - 0.5


def save(name, rgb, height):
    Image.fromarray(np.uint8(np.clip(rgb, 0, 255)), 'RGB').save(out / f'{name}.jpg', quality=86, subsampling=0)
    Image.fromarray(np.uint8(np.clip(height, 0, 255)), 'L').save(out / f'{name}-height.jpg', quality=82)


y, x = np.mgrid[:SIZE, :SIZE]
coarse = noise(16)
fine = noise(128)
grain = rng.normal(0, 1, (SIZE, SIZE))
aggregate = (rng.random((SIZE, SIZE)) > .986).astype(float)
road_h = 125 + coarse * 32 + fine * 22 + grain * 9 + aggregate * 48
road = np.stack([road_h * .72, road_h * .74, road_h * .75], axis=-1)
save('asphalt', road, road_h)

plaster_h = 175 + noise(12) * 20 + noise(72) * 12 + grain * 4
plaster = np.stack([plaster_h * 1.06, plaster_h * 1.04, plaster_h * .94], axis=-1)
save('plaster', plaster, plaster_h)

row = y // 64
joint = (y % 64 < 4) | ((x + (row % 2) * 64) % 128 < 4)
paver_h = 145 + noise(32) * 18 + fine * 16 + grain * 6 - joint * 55
pavers = np.stack([paver_h * 1.06, paver_h, paver_h * .86], axis=-1)
save('pavers', pavers, paver_h)

seam = (y % 64 < 4) | ((x + (row % 2) * 64) % 128 < 4)
variation = ((x // 128 + (row % 2)) * 17 + row * 23) % 29
roof_h = 130 + noise(32) * 21 + fine * 12 + grain * 5 + variation - seam * 43
roof = np.stack([roof_h * 1.15, roof_h * .74, roof_h * .56], axis=-1)
save('roof', roof, roof_h)

# Small woven batik-like floral geometry repeats on Emak's blouse and sarong.
from PIL import ImageDraw
cloth = Image.new('RGB', (SIZE, SIZE), (68, 113, 107))
draw = ImageDraw.Draw(cloth)
for cy in range(32, SIZE, 64):
    for cx in range(32 + (cy // 64 % 2) * 32, SIZE, 64):
        for dx, dy in [(0, -10), (10, 0), (0, 10), (-10, 0)]:
            draw.ellipse((cx+dx-5, cy+dy-5, cx+dx+5, cy+dy+5), fill=(165, 178, 136))
        draw.ellipse((cx-4, cy-4, cx+4, cy+4), fill=(213, 165, 96))
        draw.arc((cx-20, cy-20, cx+20, cy+20), 40, 130, fill=(100, 140, 115), width=2)
cloth.save(out / 'batik.jpg', quality=88, subsampling=0)

brick_row = y // 64
mortar = (y % 64 < 5) | ((x + (brick_row % 2) * 64) % 128 < 5)
brick_h = 160 + noise(24) * 30 + fine * 15 + grain * 7 - mortar * 80
bricks = np.stack([brick_h * 1.18, brick_h * .69, brick_h * .52], axis=-1)
save('brick', bricks, brick_h)
