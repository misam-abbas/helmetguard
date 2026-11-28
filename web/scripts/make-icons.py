#!/usr/bin/env python3
"""Draws the website's icons from the Android app's launcher icon (android/app/src/main/res/
drawable/ic_launcher_foreground.xml): a white shield holding a dark helmet, on dark.

    python web/scripts/make-icons.py

Writes src/app/icon.svg and favicon.ico (browser tabs), src/app/apple-icon.png (iPhone home
screen) and public/icons/icon-192.png, icon-512.png and icon-maskable-512.png (the web app
manifest). Needs Pillow.
"""
from pathlib import Path

from PIL import Image, ImageDraw

WEB = Path(__file__).resolve().parents[1]
DARK = (27, 27, 24)  # #1B1B18, the app's primary colour
LIGHT = (252, 252, 251)  # #FCFCFB

# The launcher icon's two shapes, in its 108-unit square: straight lines (L) and cubic curves (C).
SHIELD = [("M", (54, 30)), ("L", (74, 37)), ("L", (74, 53)), ("C", (74, 66), (65, 75), (54, 79)),
          ("C", (43, 75), (34, 66), (34, 53)), ("L", (34, 37))]
HELMET = [("M", (44, 54)), ("C", (44, 47), (48, 43), (54, 43)), ("C", (60, 43), (64, 47), (64, 54)),
          ("L", (64, 58)), ("L", (44, 58))]
CENTRE = (54, 54.5)


def svg_path(shape) -> str:
    parts = []
    for op, *points in shape:
        parts.append(op + " ".join(f"{x:g},{y:g}" for x, y in points))
    return " ".join(parts) + " Z"


def polygon(shape, scale: float, size: int, steps: int = 24):
    """The shape as points on a size x size canvas, grown by `scale` about the shield's centre."""
    def place(p):
        x = (CENTRE[0] + (p[0] - CENTRE[0]) * scale) * size / 108
        y = (CENTRE[1] + (p[1] - CENTRE[1]) * scale) * size / 108
        return x, y

    points, current = [], None
    for op, *pts in shape:
        if op in ("M", "L"):
            current = pts[0]
            points.append(place(current))
        else:
            (x1, y1), (x2, y2), (x3, y3) = pts
            x0, y0 = current
            for i in range(1, steps + 1):
                t = i / steps
                u = 1 - t
                x = u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3
                y = u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3
                points.append(place((x, y)))
            current = pts[2]
    return points


def draw(size: int, scale: float, radius: float) -> Image.Image:
    """The icon at `size` pixels, drawn 4x larger and shrunk for smooth edges. `radius` rounds the
    background's corners as a share of the size (0 for a full square)."""
    big = size * 4
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    pen = ImageDraw.Draw(image)
    pen.rounded_rectangle([0, 0, big - 1, big - 1], radius=int(big * radius), fill=DARK)
    pen.polygon(polygon(SHIELD, scale, big), fill=LIGHT)
    pen.polygon(polygon(HELMET, scale, big), fill=DARK)
    return image.resize((size, size), Image.LANCZOS)


def main() -> None:
    # Browser tabs: rounded corners, the shield as large as it fits.
    tab_scale = 1.45
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">'
        f'<rect width="108" height="108" rx="24" fill="#1B1B18"/>'
        f'<g transform="translate({CENTRE[0]} {CENTRE[1]}) scale({tab_scale}) translate({-CENTRE[0]} {-CENTRE[1]})">'
        f'<path fill="#FCFCFB" d="{svg_path(SHIELD)}"/><path fill="#1B1B18" d="{svg_path(HELMET)}"/></g></svg>\n'
    )
    (WEB / "src/app/icon.svg").write_text(svg, encoding="utf-8")
    draw(256, tab_scale, 0.22).save(WEB / "src/app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

    # iPhones round the corners themselves and show transparency as black: a full square.
    draw(180, 1.35, 0).convert("RGB").save(WEB / "src/app/apple-icon.png", optimize=True)

    icons = WEB / "public/icons"
    icons.mkdir(parents=True, exist_ok=True)
    draw(192, 1.45, 0.22).save(icons / "icon-192.png", optimize=True)
    draw(512, 1.45, 0.22).save(icons / "icon-512.png", optimize=True)
    # Android crops "maskable" icons to its own shape: everything important within the middle 80%.
    draw(512, 1.1, 0).convert("RGB").save(icons / "icon-maskable-512.png", optimize=True)
    print("icons written")


if __name__ == "__main__":
    main()
