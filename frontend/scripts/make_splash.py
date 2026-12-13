"""iOS launch images matching the HTML wordmark and bottom logo glow.

Regenerate with: uv run --no-project --with pillow python scripts/make_splash.py
Bump VERSION when changing the design: iOS caches startup images by URL.
"""
import math
from pathlib import Path

from PIL import Image, ImageFilter

BG = (0, 0, 0)
LOGO_SHARE = 0.56
LOGO_MAX_WIDTH = 240  # CSS pixels; keep in sync with .boot-logo in index.html
CENTER_Y = 0.48
GLOW_HEIGHT_RATIO = 0.34  # Fraction of viewport height; keep in sync with .boot-glow
GLOW_WIDTH = 1024
GLOW_HEIGHT = 512
VERSION = "v10"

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

# Color stops sampled from the bottom horizon glow of the Bolt app icon:
# (position 0=top of glow .. 1=bottom edge, (r, g, b, alpha))
GLOW_STOPS = [
    (0.00, (12, 16, 34, 0)),
    (0.18, (38, 41, 60, 48)),
    (0.32, (57, 80, 156, 175)),
    (0.45, (79, 116, 197, 225)),
    (0.56, (92, 169, 189, 242)),
    (0.66, (143, 217, 194, 250)),
    (0.76, (216, 205, 183, 252)),
    (0.86, (255, 200, 197, 255)),
    (1.00, (246, 196, 197, 255)),
]

ROOT = Path(__file__).resolve().parents[1] / "public"


def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def _sample_ramp(t: float) -> tuple[float, float, float, float]:
    if t <= GLOW_STOPS[0][0]:
        return GLOW_STOPS[0][1]
    if t >= GLOW_STOPS[-1][0]:
        return GLOW_STOPS[-1][1]
    for i in range(len(GLOW_STOPS) - 1):
        p0, c0 = GLOW_STOPS[i]
        p1, c1 = GLOW_STOPS[i + 1]
        if p0 <= t <= p1:
            local = (t - p0) / (p1 - p0)
            # Smoothstep for silky color transitions without banding.
            s = local * local * (3.0 - 2.0 * local)
            return (
                _lerp(c0[0], c1[0], s),
                _lerp(c0[1], c1[1], s),
                _lerp(c0[2], c1[2], s),
                _lerp(c0[3], c1[3], s),
            )
    return GLOW_STOPS[-1][1]


def make_glow() -> Image.Image:
    """Bake the logo's curved blue-mint-peach bottom horizon glow once."""
    w, h = 256, 128
    glow = Image.new("RGBA", (w, h))
    px = glow.load()

    for x in range(w):
        u = x / (w - 1)
        # Gentle arc rising slightly left-of-center, echoing the app icon.
        peak = 0.14 * math.exp(-((u - 0.34) / 0.32) ** 2)
        right_dip = -0.05 * math.exp(-((u - 0.88) / 0.28) ** 2)
        band_shift = peak + right_dip
        # Warm blush slightly stronger on the left-center, softer coral on right.
        coral_shift = math.exp(-((u - 0.85) / 0.35) ** 2)
        warm_highlight = math.exp(-((u - 0.33) / 0.26) ** 2)

        for y in range(h):
            v = y / (h - 1)
            # Remap vertical position using the horizon wave.
            t = (v + band_shift - 0.08) / 0.94
            r, g, b, a = _sample_ramp(max(0.0, min(1.0, t)))

            if t > 0.72:
                w_peach = min(1.0, (t - 0.72) / 0.28)
                # Bright soft peach glow around left-center bottom.
                r = min(255.0, r + 6.0 * warm_highlight * w_peach)
                g = min(255.0, g + 8.0 * warm_highlight * w_peach)
                b = min(255.0, b + 5.0 * warm_highlight * w_peach)
                # Slightly richer coral tone toward the right edge.
                g = max(0.0, g - 28.0 * coral_shift * w_peach)
                b = max(0.0, b - 30.0 * coral_shift * w_peach)

            px[x, y] = (round(r), round(g), round(b), round(a))

    glow = glow.resize((GLOW_WIDTH, GLOW_HEIGHT), Image.Resampling.BICUBIC)
    glow = glow.filter(ImageFilter.GaussianBlur(radius=18))

    # Re-pin the very top row to transparent and keep full opacity at bottom.
    # Add tiny deterministic dither to avoid 8-bit gradient banding on OLED.
    out = glow.copy()
    opx = out.load()
    for y in range(GLOW_HEIGHT):
        top_fade = min(1.0, y / (GLOW_HEIGHT * 0.22))
        top_fade = top_fade * top_fade * (3.0 - 2.0 * top_fade)
        for x in range(GLOW_WIDTH):
            r, g, b, a = opx[x, y]
            # Lightweight spatial hash dither in [-0.7, +0.7]
            d = (((x * 374761393 + y * 668265263) ^ (x * y)) & 255) / 255.0 - 0.5
            na = max(0, min(255, round(a * top_fade + d)))
            opx[x, y] = (
                max(0, min(255, round(r + d))),
                max(0, min(255, round(g + d))),
                max(0, min(255, round(b + d))),
                na,
            )

    path = ROOT / f"launch-glow-{VERSION}.webp"
    out.save(path, quality=92, method=6)
    return Image.open(path).convert("RGBA")


def make(width: int, height: int, scale: int, wordmark: Image.Image, glow: Image.Image) -> Path:
    img = Image.new("RGB", (width, height), BG)
    glow_h = round(height * GLOW_HEIGHT_RATIO)
    light = glow.resize((width, glow_h), Image.Resampling.LANCZOS)
    img.paste(light, (0, height - glow_h), light)

    logo_width = round(min(width * LOGO_SHARE, LOGO_MAX_WIDTH * scale))
    logo_height = round(logo_width * wordmark.height / wordmark.width)
    top = round(height * CENTER_Y - logo_height / 2)
    logo = wordmark.resize((logo_width, logo_height), Image.Resampling.LANCZOS)
    img.paste(logo, ((width - logo_width) // 2, top), logo)

    out = ROOT / f"apple-splash-{VERSION}-{width}-{height}.png"
    img.save(out, "PNG", optimize=True)
    return out


def main() -> None:
    wordmark = Image.open(ROOT.parent / "src" / "assets" / "bolt-wordmark-desktop.webp").convert("RGBA")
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
