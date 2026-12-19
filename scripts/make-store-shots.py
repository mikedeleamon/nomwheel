"""Frame the raw captures into captioned App Store screenshots (6.9", 1320 x 2868, no alpha).

Run from anywhere:  python3 scripts/make-store-shots.py
Reads docs/app-store/screenshots/*.png, writes docs/app-store/upload/*.png.
Colors and type follow the Gumball theme, the app's default.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "docs" / "app-store" / "screenshots"
OUT = ROOT / "docs" / "app-store" / "upload"
FONTS = ROOT / "assets" / "fonts"

W, H = 1320, 2868
INK = (17, 17, 17)
SHOT_W = 980  # width of the capture inside the frame
BORDER = 18
RADIUS = 130
SHADOW = 28
SS = 3  # supersampling for smooth corners

# (file, headline lines, subline, background)
SHOTS = [
    ("1-spin", ["Can’t decide?", "Spin for it."], "Your places become the wheel", (255, 107, 107)),
    ("2-result", ["The wheel", "has spoken."], "Directions, calls and delivery from the result", (255, 217, 61)),
    ("3-questions", ["Match the", "mood."], "Filter by vibe, budget and distance", (78, 205, 196)),
    ("4-spots", ["All your spots,", "one wheel."], "Restaurants, cuisines and nights in", (255, 159, 243)),
    ("5-history", ["Remember what", "you picked."], "And what you passed on", (84, 160, 255)),
    ("6-widget", ["Spin from your", "Home Screen."], "One tap from the widget", (232, 222, 255)),
    ("7-themes", ["Pick a look", "you love."], "49 looks, each with its own app icon", (29, 209, 161)),
]


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS / name), size)


def rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    big = Image.new("L", (size[0] * SS, size[1] * SS), 0)
    ImageDraw.Draw(big).rounded_rectangle([0, 0, big.width - 1, big.height - 1], radius * SS, fill=255)
    return big.resize(size, Image.LANCZOS)


def compose(name: str, headline: list[str], subline: str, bg: tuple[int, int, int]) -> Image.Image:
    canvas = Image.new("RGB", (W, H), bg)
    draw = ImageDraw.Draw(canvas)

    # Headline: as large as fits, the same size for both lines.
    size = 150
    while max(draw.textlength(line, font=font("BricolageGrotesque-ExtraBold.ttf", size)) for line in headline) > W - 140:
        size -= 2
    title = font("BricolageGrotesque-ExtraBold.ttf", size)
    y = 150
    for line in headline:
        draw.text((W / 2, y), line, font=title, fill=INK, anchor="ma")
        y += round(size * 1.08)
    draw.text((W / 2, y + 36), subline, font=font("DMSans-SemiBold.ttf", 52), fill=INK, anchor="ma")

    # The capture in a phone-shaped frame with the theme's hard shadow.
    shot = Image.open(RAW / f"{name}.png").convert("RGB")
    shot = shot.resize((SHOT_W, round(shot.height * SHOT_W / shot.width)), Image.LANCZOS)
    frame = (SHOT_W + BORDER * 2, shot.height + BORDER * 2)
    left = (W - frame[0]) // 2
    top = H - frame[1] - 60
    mask = rounded_mask(frame, RADIUS)
    canvas.paste(Image.new("RGB", frame, INK), (left + SHADOW, top + SHADOW), mask)
    canvas.paste(Image.new("RGB", frame, INK), (left, top), mask)
    canvas.paste(shot, (left + BORDER, top + BORDER), rounded_mask(shot.size, RADIUS - BORDER))

    if top < y + 150:
        raise SystemExit(f"{name}: the frame (top {top}) runs into the caption (bottom {y + 110})")
    return canvas


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, headline, subline, bg in SHOTS:
        compose(name, headline, subline, bg).save(OUT / f"{name}.png")
        print("wrote", OUT / f"{name}.png")


if __name__ == "__main__":
    main()
