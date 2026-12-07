"""
Draws the New Year app icon: the normal icon with a Santa hat on the microphone and snow.

    python3 scripts/icon/holiday.py           # writes the holiday icon into assets/
    python3 scripts/icon/holiday.py --restore # puts the normal icon back

The normal icon lives in scripts/icon/base/ and is never changed. Needs Pillow.
"""
import math
import random
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BASE = Path(__file__).resolve().parent / 'base'
ASSETS = ROOT / 'assets'
FILES = ['icon.png', 'android-icon-foreground.png', 'android-icon-background.png']
SS = 4  # drawn this many times larger, then scaled down, for smooth edges

RED, RED_DARK = (232, 40, 60), (176, 22, 46)
FUR, FUR_SHADE = (255, 255, 255), (214, 220, 238)


def bezier(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n
        a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def hat(size, cx, cy, scale, tilt):
    """The hat as an RGBA layer; (cx, cy) is the middle of the fur band, in icon pixels."""
    S = size * SS
    rad = math.radians(tilt)

    def tr(p):
        x, y = p[0] * scale, p[1] * scale
        return ((cx + x * math.cos(rad) - y * math.sin(rad)) * SS, (cy + x * math.sin(rad) + y * math.cos(rad)) * SS)

    def poly(points):
        return [tr(p) for p in points]

    # Cone: up the left side to the peak, over to the drooping tip, back along the underside.
    cone = (bezier((-98, 0), (-92, -70), (-40, -110), (30, -114))
            + bezier((30, -114), (95, -116), (140, -88), (150, -42))
            + bezier((150, -42), (128, -72), (104, -84), (78, -78))
            + bezier((78, -78), (92, -50), (98, -24), (98, 0)))
    fold = (bezier((78, -78), (104, -84), (128, -72), (150, -42))
            + bezier((150, -42), (118, -58), (96, -62), (86, -58)))

    layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.polygon(poly(cone), fill=RED)
    d.polygon(poly(fold), fill=RED_DARK)
    # A darker right side, so the cone reads as round.
    shade = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shade).polygon(poly(bezier((30, -114), (95, -116), (140, -88), (150, -42)) + [(98, 0), (40, 0)]
                                       + bezier((40, 0), (70, -50), (60, -90), (30, -114))), fill=RED_DARK + (90,))
    cone_mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(cone_mask).polygon(poly(cone), fill=255)
    layer.paste(shade, (0, 0), ImageChops.multiply(shade.getchannel('A'), cone_mask))

    def capsule(x0, y0, x1, y1, fill):
        r = (y1 - y0) / 2
        d.line([tr((x0 + r, y0 + r)), tr((x1 - r, y0 + r))], fill=fill, width=round(2 * r * scale * SS))
        for x in (x0 + r, x1 - r):
            c = tr((x, y0 + r))
            rr = r * scale * SS
            d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=fill)

    def ball(x, y, r, fill):
        c = tr((x, y))
        rr = r * scale * SS
        d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=fill)

    # Fur band and pompom, each with a soft lower shade.
    capsule(-118, -24, 118, 36, FUR_SHADE)
    capsule(-118, -30, 118, 28, FUR)
    ball(152, -36, 36, FUR_SHADE)
    ball(150, -41, 34, FUR)
    return layer.resize((size, size), Image.LANCZOS)


def with_shadow(layer, offset, blur, alpha):
    a = layer.getchannel('A').filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * alpha // 255)
    shadow = Image.new('RGBA', layer.size, (10, 6, 40, 0))
    shadow.putalpha(ImageChops.offset(a, 0, offset))
    return Image.alpha_composite(shadow, layer)


def snow(img, count, seed, keep_clear=None):
    """Snow dots on the dark background only: never on the logo."""
    size = img.size[0]
    dark = img.convert('L').point(lambda v: 255 if v < 95 else 0).filter(ImageFilter.MinFilter(41))
    if keep_clear is not None:
        dark = ImageChops.multiply(dark, ImageChops.invert(keep_clear.filter(ImageFilter.MaxFilter(41))))
    rng = random.Random(seed)
    layer = Image.new('RGBA', (size * SS, size * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    placed, tries = [], 0
    while len(placed) < count and tries < 20000:
        tries += 1
        x, y = rng.uniform(40, size - 40), rng.uniform(40, size - 40)
        if not dark.getpixel((int(x), int(y))) or any((x - px) ** 2 + (y - py) ** 2 < 70 ** 2 for px, py in placed):
            continue
        placed.append((x, y))
        r = rng.uniform(5, 13)
        d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=(255, 255, 255, int(rng.uniform(120, 235))))
    return Image.alpha_composite(img.convert('RGBA'), layer.resize((size, size), Image.LANCZOS))


def main():
    if '--restore' in sys.argv:
        for f in FILES:
            shutil.copy(BASE / f, ASSETS / f)
        print('normal icon restored')
        return

    # iOS and store icon: the microphone's top is at (512, 300).
    icon = Image.open(BASE / 'icon.png').convert('RGBA')
    h = with_shadow(hat(1024, 512, 322, 1.0, 9), 10, 8, 150)
    icon = snow(icon, 26, 7, keep_clear=h.getchannel('A'))
    Image.alpha_composite(icon, h).convert('RGB').save(ASSETS / 'icon.png')

    # Android: the same drawing at 0.66 around the centre; the snow goes on the background layer.
    k = 0.66
    fg = Image.open(BASE / 'android-icon-foreground.png').convert('RGBA')
    h = with_shadow(hat(1024, 512, 512 + (322 - 512) * k, k, 9), 7, 5, 150)
    Image.alpha_composite(fg, h).save(ASSETS / 'android-icon-foreground.png')
    bg = Image.open(BASE / 'android-icon-background.png').convert('RGBA')
    logo = fg.getchannel('A')
    snow(bg, 30, 11, keep_clear=ImageChops.lighter(logo, h.getchannel('A'))).convert('RGB').save(ASSETS / 'android-icon-background.png')
    print('holiday icon written')


if __name__ == '__main__':
    main()
