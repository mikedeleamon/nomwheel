"""Draw the Nomwheel logo (the 16-spoke wheel) into the app's icon PNGs, one icon set per theme.

Run from the project root:  python3 scripts/make-icons.py   (needs node: colors come from
src/theme/themes.ts via scripts/theme-json.mjs, so the icons always match the app)
Geometry matches src/components/Logo.tsx: a 220-unit wheel with a 6-unit rim, eight 14-unit
bars through the centre (16 spokes) and a 76-unit hub with a 4-unit rim.

Gumball (the default theme) is the primary icon: assets/icon.png, icon-dark.png, icon-tinted.png.
The other themes go to assets/icons/<themeId>/ and become iOS alternate icons
(plugins/withAlternateIcons.js); the app switches to the chosen theme's icon.
"""

import json
import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path(__file__).resolve().parent.parent / "assets"

SPOKE_ALPHA = 0.9  # spokes sit at 90% opacity over the wheel face

TINT_SHADOW = (110, 110, 110)  # shadow/glow gray in the tinted icon: dimmer than the white wheel
UNIT = 220.0  # logo design size
SS = 4  # supersampling factor for smooth edges


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def blend(fg, bg, a):
    return tuple(round(f * a + b * (1 - a)) for f, b in zip(fg, bg))


def draw_wheel(size: int, mono: tuple[int, int, int, int] | None = None, theme: dict | None = None) -> Image.Image:
    """Return a transparent RGBA image of the wheel, `size` px across, in the given theme's colors."""
    theme = theme or {"primary": (255, 255, 255), "surface": (0, 0, 0), "spokes": ["#FFFFFF"] * 8}
    PRIMARY, SURFACE, SPOKES = theme["primary"], theme["surface"], theme["spokes"]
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
    for i in range(8):
        hx = SPOKES[i % len(SPOKES)]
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


ROOT = Path(__file__).resolve().parent.parent
# Themes whose look is dark even in light mode: their light icon uses the dark palette too.
DARK_ICON = {"nightMarket"}


def parse_color(c: str) -> tuple[tuple[int, int, int], float]:
    """'#RRGGBB' or 'rgba(r,g,b,a)' -> ((r, g, b), alpha)."""
    c = c.strip()
    if c.startswith("rgba"):
        r, g, b, a = (x.strip() for x in c[c.index("(") + 1 : c.index(")")].split(","))
        return (int(r), int(g), int(b)), float(a)
    return hex_rgb(c), 1.0


def logo_theme(colors: dict) -> dict:
    """The in-app Logo's colors (src/components/Logo.tsx): rim, surface face, spokes minus the face color."""
    own = [x for x in (colors.get("logo") or colors["wheel"]) if x.lower() != colors["surface"].lower()]
    return {
        "primary": parse_color(colors["rim"])[0],
        "surface": parse_color(colors["surface"])[0],
        "spokes": own or colors["wheel"],
    }


def themed_icon(theme: dict, scheme: str, opaque: bool) -> Image.Image:
    """1024 px icon: the wheel in the theme's colors, with its hard shadow or neon glow.
    Opaque = the theme's background behind it (light icon); else transparent (iOS dark icon)."""
    colors = theme[scheme]
    shape = theme["shape"]
    wheel = 760
    bg_rgb = parse_color(colors["background"])[0]
    out = Image.new("RGBA", (1024, 1024), bg_rgb + (255,) if opaque else (0, 0, 0, 0))
    shadow_rgb, shadow_a = parse_color(colors["shadow"])
    off = (1024 - wheel) // 2
    if shape["glow"]:
        glow = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse([off - 10, off - 10, off + wheel + 10, off + wheel + 10], outline=shadow_rgb + (230,), width=44)
        out.alpha_composite(glow.filter(ImageFilter.GaussianBlur(28)))
    elif shape["shadow"] > 0:
        d = round(wheel * 0.045)
        disc = Image.new("RGBA", (1024 * SS, 1024 * SS), (0, 0, 0, 0))
        o, w = (off - d // 2 + d) * SS, wheel * SS
        ImageDraw.Draw(disc).ellipse([o, o, o + w, o + w], fill=shadow_rgb + (round(255 * shadow_a),))
        out.alpha_composite(disc.resize((1024, 1024), Image.LANCZOS))
        off -= d // 2  # keep the wheel + shadow pair centred
    out.alpha_composite(draw_wheel(wheel, theme=logo_theme(colors)), (off, off))
    return out


def tinted_icon(theme: dict) -> Image.Image:
    """1024 px tinted icon (iOS 18+, also the source for the clear look): a grayscale white wheel on black,
    with the light icon's hard shadow or neon glow in gray. It must not be transparent: expo prebuild
    flattens it onto white."""
    shape = theme["shape"]
    wheel = 760
    out = Image.new("RGBA", (1024, 1024), (0, 0, 0, 255))
    off = (1024 - wheel) // 2
    if shape["glow"]:
        glow = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse([off - 10, off - 10, off + wheel + 10, off + wheel + 10], outline=TINT_SHADOW + (230,), width=44)
        out.alpha_composite(glow.filter(ImageFilter.GaussianBlur(28)))
    elif shape["shadow"] > 0:
        d = round(wheel * 0.045)
        off -= d // 2  # keep the wheel + shadow pair centred
        disc = Image.new("RGBA", (1024 * SS, 1024 * SS), (0, 0, 0, 0))
        dd = ImageDraw.Draw(disc)
        w = wheel * SS
        # The shadow, then a black face over it so it doesn't show through the gaps between the spokes.
        for o, fill in (((off + d) * SS, TINT_SHADOW), (off * SS, (0, 0, 0))):
            dd.ellipse([o, o, o + w, o + w], fill=fill + (255,))
        out.alpha_composite(disc.resize((1024, 1024), Image.LANCZOS))
    out.alpha_composite(draw_wheel(wheel, mono=(255, 255, 255, 255)), (off, off))
    return out.convert("RGB")


def load_themes() -> list[dict]:
    raw = subprocess.run(["node", str(ROOT / "scripts" / "theme-json.mjs")], check=True, capture_output=True, text=True)
    return json.loads(raw.stdout)


def main() -> None:
    themes = load_themes()
    by_id = {t["id"]: t for t in themes}
    gumball = by_id["gumball"]

    # Primary icon: Gumball, the default theme.
    themed_icon(gumball, "light", True).convert("RGB").save(ASSETS / "icon.png")
    themed_icon(gumball, "dark", False).save(ASSETS / "icon-dark.png")
    tinted_icon(gumball).save(ASSETS / "icon-tinted.png")

    # Alternate icons for the other themes.
    for t in themes:
        if t["id"] == "gumball":
            continue
        d = ASSETS / "icons" / t["id"]
        d.mkdir(parents=True, exist_ok=True)
        themed_icon(t, "dark" if t["id"] in DARK_ICON else "light", True).convert("RGB").save(d / "icon.png")
        themed_icon(t, "dark", False).save(d / "icon-dark.png")
        tinted_icon(t).save(d / "icon-tinted.png")

    # Launch screen logos on transparent, Gumball: dark, and light (white face, as in the app).
    on_canvas(1024, 1024, (0, 0, 0, 0), theme=logo_theme(gumball["dark"])).save(ASSETS / "splash-icon.png")
    on_canvas(1024, 1024, (0, 0, 0, 0), theme=logo_theme(gumball["light"])).save(ASSETS / "splash-icon-light.png")
    # Android adaptive icon: keep the wheel inside the 66% safe zone, on the Gumball background.
    on_canvas(512, 320, (0, 0, 0, 0), theme=logo_theme(gumball["light"])).save(ASSETS / "android-icon-foreground.png")
    Image.new("RGB", (512, 512), parse_color(gumball["light"]["background"])[0]).save(ASSETS / "android-icon-background.png")
    print(f"Wrote icons to {ASSETS} ({len(themes)} themes)")


def on_canvas(canvas: int, wheel: int, bg, theme: dict | None = None) -> Image.Image:
    out = Image.new("RGBA", (canvas, canvas), bg)
    w = draw_wheel(wheel, theme=theme)
    off = (canvas - wheel) // 2
    out.alpha_composite(w, (off, off))
    return out


if __name__ == "__main__":
    main()
