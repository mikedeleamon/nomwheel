"""Draw the 90s Squiggle theme's decorations (original art: chalky teal swooshes + purple squiggles).

Usage: python3 scripts/make-decor.py   -> assets/decor/squiggle-header.png, squiggle-result.png (3x)
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "assets" / "decor"
S = 3  # pixels per point
TEAL, PURPLE, MAGENTA = (0x11, 0xC5, 0xC9), (0x3F, 0x2A, 0x8C), (0xB0, 0x3A, 0xBF)
rng = np.random.default_rng(7)


def catmull(points, steps=24):
    """Smooth curve through the points."""
    p = [points[0], *points, points[-1]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = (np.array(v, float) for v in p[i - 1 : i + 3])
        for t in np.linspace(0, 1, steps, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(np.array(points[-1], float))
    return [(x * S, y * S) for x, y in out]


def stroke(size, points, width, offset=(0, 0)):
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    pts = [(x + offset[0] * S, y + offset[1] * S) for x, y in catmull(points)]
    w = int(width * S)
    d.line(pts, fill=255, width=w, joint="curve")
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
    return np.asarray(m, float) / 255


def smooth_noise(shape, scale):
    small = rng.random((max(2, shape[0] // scale), max(2, shape[1] // scale)))
    img = Image.fromarray((small * 255).astype(np.uint8)).resize((shape[1], shape[0]), Image.BICUBIC)
    return np.asarray(img, float) / 255 - 0.5


def roughen(mask, amount):
    """Wobble the edges by displacing pixels along a smooth random field."""
    h, w = mask.shape
    dx = smooth_noise(mask.shape, 6) * amount * S + smooth_noise(mask.shape, 2) * amount * S * 0.5
    dy = smooth_noise(mask.shape, 6) * amount * S + smooth_noise(mask.shape, 2) * amount * S * 0.5
    yy, xx = np.mgrid[0:h, 0:w]
    return mask[np.clip((yy + dy).astype(int), 0, h - 1), np.clip((xx + dx).astype(int), 0, w - 1)]


def chalk(mask):
    """Grainy chalk: speckled holes, denser toward the edges, then rough edges."""
    blur = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5 * S)), float) / 255
    h, w = mask.shape
    # Speckles about 2 pt across: coarse noise, upscaled without smoothing.
    coarse = Image.fromarray((rng.random((h // 4 + 1, w // 4 + 1)) * 255).astype(np.uint8)).resize((w, h), Image.NEAREST)
    grain = np.asarray(coarse, float) / 255
    edge = np.clip(1 - blur, 0, 1)
    holes = grain < (0.025 + 0.6 * edge**2.2)
    return roughen(mask * ~holes, 5)


def render(name, size_pt, swooshes, squiggles):
    size = (size_pt[0] * S, size_pt[1] * S)
    rgba = np.zeros((size[1], size[0], 4), float)

    def paint(alpha, color):
        a = np.clip(alpha, 0, 1)[..., None]
        rgba[..., :3] = rgba[..., :3] * (1 - a) + np.array(color) * a
        rgba[..., 3:] = rgba[..., 3:] * (1 - a) + a

    teal = np.zeros((size[1], size[0]))
    for pts, width in swooshes:
        teal = np.maximum(teal, stroke(size, pts, width))
    paint(chalk(teal), TEAL)
    for pts, width in squiggles:
        paint(roughen(stroke(size, pts, width * 0.75, offset=(3, 4)), 2.5), MAGENTA)
        paint(roughen(stroke(size, pts, width), 2.5), PURPLE)
    rgba[..., 3] *= 255
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba.astype(np.uint8), "RGBA").save(OUT / name, optimize=True)
    print("wrote", OUT / name)


# Behind screen titles: 390 x 190 pt.
render(
    "squiggle-header.png",
    (390, 190),
    swooshes=[
        ([(-30, 44), (60, 14), (140, 10), (205, 34)], 52),
        ([(235, -12), (295, 18), (352, 36), (420, 26)], 44),
        ([(268, 128), (322, 100), (370, 104), (420, 132)], 40),
        ([(-20, 156), (30, 136), (72, 146), (112, 172)], 30),
    ],
    squiggles=[
        ([(150, 74), (166, 50), (186, 62), (176, 92), (160, 80), (176, 56), (206, 50), (230, 66), (244, 90), (266, 96), (288, 78), (306, 60), (330, 58)], 8),
        ([(196, 168), (214, 152), (232, 166), (252, 176), (272, 160), (292, 148), (314, 160)], 7),
    ],
)

# Behind the result screen's badge: 390 x 330 pt.
render(
    "squiggle-result.png",
    (390, 330),
    swooshes=[
        ([(-30, 74), (50, 26), (130, 32), (195, 82)], 56),
        ([(212, 44), (282, 4), (352, 12), (420, 62)], 50),
        ([(-20, 236), (30, 206), (80, 214), (124, 256)], 40),
        ([(278, 226), (320, 194), (372, 202), (420, 244)], 44),
    ],
    squiggles=[
        ([(30, 146), (52, 116), (78, 136), (66, 168), (44, 150), (60, 122), (96, 118), (124, 142), (138, 164)], 8),
        ([(262, 152), (282, 128), (304, 150), (324, 160), (348, 138), (370, 126), (392, 146)], 8),
    ],
)
