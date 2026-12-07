"""Bake the ambient ray mask once, instead of blurring it every GPU frame."""
from pathlib import Path
import sys
import math
from PIL import Image, ImageDraw, ImageFilter

SIZE = 256
RAYS = [
    ([(456.1, 417.1), (669.3, 79.7), (615.8, 475.3)], .8),
    ([(528.2, 403.1), (906.3, 275.1), (615.8, 548.8)], .6),
    ([(600.5, 446.5), (958.3, 623.3), (559.4, 611.4)], .9),
    ([(619.9, 533.9), (728.0, 918.2), (469.8, 613.7)], .5),
    ([(572.8, 603.8), (377.5, 951.9), (410.2, 554.1)], .8),
    ([(484.5, 618.6), (95.1, 706.4), (412.6, 464.5)], .6),
    ([(417.1, 567.9), (79.7, 354.7), (475.3, 408.2)], .9),
    ([(409.5, 471.7), (369.9, 74.5), (571.2, 419.2)], .7),
]
mask = Image.new('L', (SIZE, SIZE))
draw = ImageDraw.Draw(mask)
for points, opacity in RAYS:
    draw.polygon([(x * SIZE / 1024, y * SIZE / 1024) for x, y in points], fill=round(255 * opacity))
mask = mask.filter(ImageFilter.GaussianBlur(30 * SIZE / 1024))
def gradient(radius, stops):
    for (start, a), (end, b) in zip(stops, stops[1:]):
        if radius <= end:
            return a + (b - a) * max(0, (radius - start) / (end - start))
    return stops[-1][1]

# Flatten the centre glow and both falloff masks into the ray alpha once.
# Firefox can then rotate one masked image without nesting render surfaces.
for y in range(SIZE):
    for x in range(SIZE):
        radius = math.hypot((x + .5 - SIZE / 2) / (SIZE / 2), (y + .5 - SIZE / 2) / (SIZE / 2))
        base = gradient(radius, [(0, .4), (.24, .2), (.58, 0)])
        fade = gradient(radius, [(0, 1), (.28, 1), (.51, 11 / 15), (.76, 4 / 15), (.98, 0)])
        outer = gradient(radius, [(0, 1), (.6, 1), (.82, 8 / 15), (1, 0)])
        ray = mask.getpixel((x, y)) / 255
        mask.putpixel((x, y), round(255 * (ray + base * (1 - ray)) * fade * outer))
image = Image.new('RGBA', mask.size, 'white')
image.putalpha(mask)
target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'src/assets/cd-ambient-rays.png'
image.save(target, optimize=True)
