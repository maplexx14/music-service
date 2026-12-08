"""iOS launch images matching the HTML wordmark and baked Flow glow.

Regenerate with python scripts/make_splash.py. Bump VERSION when changing
the design: iOS caches startup images by URL.
"""
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter

BG = (0, 0, 0)
LOGO_SHARE = 0.46
LOGO_MAX_WIDTH = 192  # CSS pixels
GLOW_SHARE = 1.4
GLOW_MAX_WIDTH = 700  # CSS pixels; keep in sync with .boot-glow in index.html
CENTER_Y = 0.5
VERSION = "v9"

# (width_px, height_px, scale)
SIZES = [
    (1290, 2796, 3),  # 16 Pro Max / 15 Pro Max
    (1179, 2556, 3),  # 16 Pro / 15 Pro
    (1284, 2778, 3),  # 14 Pro Max / 13 Pro Max / 12 Pro Max
    (1170, 2532, 3),  # 14 / 13 / 12
    (1179, 2556, 3),  # duplicate handled by set below
    (1125, 2436, 3),  # 13 mini / 12 mini / 11 Pro / XS / X
    (1242, 2688, 3),  # 11 Pro Max / XS Max
    (828, 1792, 2),   # 11 / XR
    (1242, 2208, 3),  # 11 / XS Max @3x alt
    (750, 1334, 2),   # 8 / 7 / 6s
    (640, 1136, 2),   # SE 1st gen
]

ROOT = Path(__file__).resolve().parents[1] / "public"


def make_glow() -> Image.Image:
    """Flatten the Flow ray texture and its three tinted layers once."""
    mask = Image.open(ROOT.parent / "src/assets/cd-ambient-rays.png").getchannel("A")
    glow = Image.new("RGBA", (768, 768))
    for color, opacity, angle, size, blur in [
        ("#b08ce9", .62 * .75, 120, (900, 788), 5),
        ("#c4b0f0", .95 * .75, 0, (830, 644), 0),
        ("#8295df", .58 * .75, -123.582, (710, 566), 1),
    ]:
        alpha = ImageEnhance.Brightness(mask.filter(ImageFilter.GaussianBlur(blur))).enhance(opacity)
        layer = Image.new("RGBA", mask.size, color)
        layer.putalpha(alpha)
        layer = layer.rotate(-angle, Image.Resampling.BICUBIC).resize(size, Image.Resampling.LANCZOS)
        glow.alpha_composite(layer, ((768 - size[0]) // 2, (768 - size[1]) // 2))
    path = ROOT / f"launch-glow-{VERSION}.webp"
    glow.save(path, quality=95, method=6)
    # Use the same decoded texture as the HTML splash.
    return Image.open(path).convert("RGBA")


def make(width: int, height: int, scale: int, wordmark: Image.Image, glow: Image.Image) -> Path:
    img = Image.new("RGB", (width, height), BG)
    glow_size = round(min(width * GLOW_SHARE, GLOW_MAX_WIDTH * scale))
    light = glow.resize((glow_size, glow_size), Image.Resampling.LANCZOS)
    img.paste(light, ((width - glow_size) // 2, round(height * CENTER_Y - glow_size / 2)), light)
    logo_width = round(min(width * LOGO_SHARE, LOGO_MAX_WIDTH * scale))
    logo_height = round(logo_width * wordmark.height / wordmark.width)
    top = round(height * CENTER_Y - logo_height / 2)
    logo = wordmark.resize((logo_width, logo_height), Image.LANCZOS)
    img.paste(logo, ((width - logo_width) // 2, top), logo)
    out = ROOT / f"apple-splash-{VERSION}-{width}-{height}.png"
    img.save(out, "PNG", optimize=True)
    return out


def main() -> None:
    wordmark = Image.open(ROOT.parent / "src" / "assets" / "bolt-wordmark.webp").convert("RGBA")
    glow = make_glow()
    seen = set()
    lines = []
    for w, h, s in SIZES:
        if (w, h) in seen:
            continue
        seen.add((w, h))
        path = make(w, h, s, wordmark, glow)
        media = f"(device-width: {w // s}px) and (device-height: {h // s}px) and (-webkit-device-pixel-ratio: {s})"
        lines.append(f'    <link rel="apple-touch-startup-image" href="/{path.name}" media="{media}" />')
    print("\n".join(lines))


if __name__ == "__main__":
    main()
