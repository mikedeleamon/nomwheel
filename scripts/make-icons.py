"""Draw the Nomwheel logo (the 16-spoke wheel) into the app's icon PNGs.

Run from the project root:  python3 scripts/make-icons.py
Geometry matches src/components/Logo.tsx: a 220-unit wheel with a 6-unit rim, eight 14-unit
bars through the centre (16 spokes) and a 76-unit hub with a 4-unit rim. Colors are the dark
theme palette in src/theme/index.ts.
"""

import math
from pathlib import Path

from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parent.parent / "assets"

BACKGROUND = (0x17, 0x11, 0x0E)
SURFACE = (0x22, 0x1A, 0x15)
PRIMARY = (0xFF, 0x6A, 0x4D)
SPOKES = ["#FF6A4D", "#FFB840", "#4CC27E", "#5A9BF0", "#B47AD0", "#F08AAD", "#2EC4C4", "#FF9562"]
SPOKE_ALPHA = 0.9  # spokes sit at 90% opacity over the wheel face

UNIT = 220.0  # logo design size
SS = 4  # supersampling factor for smooth edges


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def blend(fg, bg, a):
    return tuple(round(f * a + b * (1 - a)) for f, b in zip(fg, bg))


def draw_wheel(size: int, mono: tuple[int, int, int, int] | None = None) -> Image.Image:
    """Return a transparent RGBA image of the wheel, `size` px across."""
    big = size * SS
    s = big / UNIT  # px per design unit
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = big / 2

    def color(rgb):
        return mono if mono else rgb + (255,)

    # Rim (outer disc), then the face inside it.
    d.ellipse([0, 0, big - 1, big - 1], fill=color(PRIMARY))
    face_r = (UNIT / 2 - 6) * s
    face = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    fd = ImageDraw.Draw(face)
    fd.ellipse([c - face_r, c - face_r, c + face_r, c + face_r], fill=(0, 0, 0, 0) if mono else SURFACE + (255,))
    if not mono:
        img.alpha_composite(face)

    # Spokes: rounded bars through the centre, clipped to the face.
    spokes = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    sd = ImageDraw.Draw(spokes)
    half_w = 7 * s
    half_len = (UNIT / 2) * s
    for i, hx in enumerate(SPOKES):
        rgb = blend(hex_rgb(hx), SURFACE, SPOKE_ALPHA)
        ang = math.radians(i * 22.5)
        # Bar axis is vertical at 0 degrees, rotating clockwise.
        ux, uy = math.sin(ang), -math.cos(ang)
        px, py = -uy, ux
        pts = [
            (c + ux * half_len + px * half_w, c + uy * half_len + py * half_w),
            (c + ux * half_len - px * half_w, c + uy * half_len - py * half_w),
            (c - ux * half_len - px * half_w, c - uy * half_len - py * half_w),
            (c - ux * half_len + px * half_w, c - uy * half_len + py * half_w),
        ]
        sd.polygon(pts, fill=color(rgb))
    clip = Image.new("L", (big, big), 0)
    ImageDraw.Draw(clip).ellipse([c - face_r, c - face_r, c + face_r, c + face_r], fill=255)
    if mono:
        # Monochrome: rim ring + spokes, transparent face.
        ring = Image.new("L", (big, big), 0)
        rd = ImageDraw.Draw(ring)
        rd.ellipse([0, 0, big - 1, big - 1], fill=255)
        rd.ellipse([c - face_r, c - face_r, c + face_r, c + face_r], fill=0)
        img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        img.paste(mono, mask=ring)
    blank = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    img.alpha_composite(Image.composite(spokes, blank, clip))

    # Hub: rim disc then face.
    d = ImageDraw.Draw(img)
    hub_r = 38 * s
    inner_r = (38 - 4) * s
    d.ellipse([c - hub_r, c - hub_r, c + hub_r, c + hub_r], fill=color(PRIMARY))
    if mono:
        d.ellipse([c - inner_r, c - inner_r, c + inner_r, c + inner_r], fill=(0, 0, 0, 0))
    else:
        d.ellipse([c - inner_r, c - inner_r, c + inner_r, c + inner_r], fill=SURFACE + (255,))

    return img.resize((size, size), Image.LANCZOS)


def on_canvas(canvas: int, wheel: int, bg) -> Image.Image:
    out = Image.new("RGBA", (canvas, canvas), bg)
    w = draw_wheel(wheel)
    off = (canvas - wheel) // 2
    out.alpha_composite(w, (off, off))
    return out


def main() -> None:
    # iOS app icon: opaque, dark background, wheel at ~80%.
    on_canvas(1024, 820, BACKGROUND + (255,)).convert("RGB").save(ASSETS / "icon.png")
    # iOS 18+ dark icon: wheel on transparent; the system draws its own dark backdrop.
    on_canvas(1024, 820, (0, 0, 0, 0)).save(ASSETS / "icon-dark.png")
    # iOS 18+ tinted icon: white rim, spokes and hub on transparent; the system tints it.
    tinted = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    tinted.alpha_composite(draw_wheel(820, mono=(255, 255, 255, 255)), (102, 102))
    tinted.save(ASSETS / "icon-tinted.png")
    # Splash image: wheel on transparent.
    on_canvas(1024, 1024, (0, 0, 0, 0)).save(ASSETS / "splash-icon.png")
    # Android adaptive icon: keep the wheel inside the 66% safe zone.
    on_canvas(512, 320, (0, 0, 0, 0)).save(ASSETS / "android-icon-foreground.png")
    Image.new("RGBA", (512, 512), BACKGROUND + (255,)).save(ASSETS / "android-icon-background.png")
    mono = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    mono.alpha_composite(draw_wheel(270, mono=(255, 255, 255, 255)), (81, 81))
    mono.save(ASSETS / "android-icon-monochrome.png")
    # Web favicon.
    on_canvas(48, 46, (0, 0, 0, 0)).save(ASSETS / "favicon.png")
    print("Wrote icons to", ASSETS)


if __name__ == "__main__":
    main()
