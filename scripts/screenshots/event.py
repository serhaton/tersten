#!/usr/bin/env python3
"""
Builds the two App Store in-app event images per language:
  python3 scripts/screenshots/event.py <version> [screenshots version]   e.g. 1.3 1.2
Writes store-screenshots/<version>/in-app-event/<lang>/card-1920x1080.png and details-1080x1920.png.
The App Store lays the event name and description over the lower part of both, so that part holds
only background. No text is drawn here. Lays the picture out as a web page and photographs it with
headless Chrome, like product_page.py.
"""
import os, random, subprocess, sys, tempfile
from PIL import Image

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# The holiday logo without its background.
LOGO = os.path.join(ROOT, 'assets', 'android-icon-foreground.png')
SHOT = '02-player1'  # the Christmas theme
# Emoji, x %, y %, size as % of the shorter side, rotation.
STICKERS = {
    'card': [('🎄', 6, 20, 13, -8), ('🎁', 47, 14, 9, 10), ('⛄', 52, 52, 11, -6), ('🎅', 93, 18, 12, 8),
             ('🔔', 91, 62, 9, -10), ('⭐', 30, 8, 8, 6), ('🦌', 6, 55, 9, 6)],
    'details': [('🎄', 12, 8, 13, -8), ('🎅', 88, 9, 13, 8), ('🎁', 9, 40, 11, 10), ('⛄', 91, 44, 12, -6),
                ('🔔', 13, 62, 9, -10), ('⭐', 88, 66, 10, 6)],
}

def page(kind, lang, shots, w, h):
    card = kind == 'card'
    m = min(w, h)
    rng = random.Random(7 if card else 11)
    snow = ''.join(
        f'<i style="left:{rng.uniform(0, 100):.1f}%;top:{rng.uniform(0, 96):.1f}%;width:{r:.1f}px;height:{r:.1f}px;opacity:{rng.uniform(0.45, 0.95):.2f}"></i>'
        for r in (rng.uniform(0.004, 0.014) * m for _ in range(110)))
    stickers = ''.join(
        f'<span class="s" style="left:{x}%;top:{y}%;font-size:{s * m / 100}px;transform:translate(-50%,-50%) rotate({r}deg)">{e}</span>'
        for e, x, y, s, r in STICKERS[kind])
    # Card: logo on the left, phone on the right, both above the text area. Details: logo over the phone.
    logo = (f'left:{w * 0.27}px;top:{h * 0.33}px;width:{h * 0.6}px' if card
            else f'left:{w * 0.5}px;top:{h * 0.16}px;width:{w * 0.52}px')
    phone = (f'left:{w * 0.72}px;top:{h * 0.07}px;height:{h * 1.05}px;transform:translateX(-50%) rotate(6deg)' if card
             else f'left:{w * 0.5}px;top:{h * 0.29}px;height:{h * 0.5}px;transform:translateX(-50%)')
    ph = h * (1.05 if card else 0.5)
    return f'''<!doctype html><html lang="{lang}"><meta charset="utf-8"><style>
html, body {{ margin: 0; width: {w}px; height: {h}px; overflow: hidden; }}
body {{ position: relative; background: linear-gradient(165deg, #0B3B3C 0%, #0F5B4F 48%, #8E1F33 82%, #C2182B 100%); }}
.glow {{ position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(255,215,106,0.32), rgba(255,215,106,0) 68%); }}
i {{ position: absolute; border-radius: 50%; background: #fff; }}
.hill {{ position: absolute; border-radius: 50%; background: #fff; }}
.s {{ position: absolute; line-height: 1; filter: drop-shadow(0 {m * 0.01}px {m * 0.012}px rgba(0,0,0,0.3)); }}
.logo {{ position: absolute; {logo}; transform: translate(-50%, -50%); filter: drop-shadow(0 {m * 0.012}px {m * 0.02}px rgba(0,0,0,0.35)); }}
.phone {{ position: absolute; {phone}; aspect-ratio: 1320 / 2868; box-sizing: content-box;
  border: {ph * 0.016}px solid #14142B; border-radius: {ph * 0.075}px; overflow: hidden;
  box-shadow: 0 {m * 0.02}px {m * 0.05}px rgba(5,20,20,0.55); background: #14142B; }}
.phone img {{ width: 100%; height: 100%; display: block; }}
.fade {{ position: absolute; left: 0; right: 0; bottom: 0; height: {45 if card else 30}%;
  background: linear-gradient(180deg, rgba(8,28,30,0) 0%, rgba(8,28,30,0.78) 100%); }}
</style><body>
<div class="glow" style="left:{w * (0.27 if card else 0.5) - m * 0.55}px;top:{h * (0.33 if card else 0.16) - m * 0.55}px;width:{m * 1.1}px;height:{m * 1.1}px"></div>
<div class="hill" style="left:-{w * 0.2}px;bottom:-{h * 0.2}px;width:{w * 0.9}px;height:{h * 0.34}px;opacity:0.16"></div>
<div class="hill" style="right:-{w * 0.25}px;bottom:-{h * 0.22}px;width:{w * 0.95}px;height:{h * 0.36}px;opacity:0.11"></div>
{snow}{stickers}
<img class="logo" src="file://{LOGO}">
<div class="phone"><img src="file://{shots}/{SHOT}.png"></div>
<div class="fade"></div>
</body></html>'''

def main():
    version = sys.argv[1]
    source = sys.argv[2] if len(sys.argv) > 2 else version
    for lang in ('tr', 'en'):
        shots = os.path.join(ROOT, 'store-screenshots', source, '6.9-inch', lang)
        out = os.path.join(ROOT, 'store-screenshots', version, 'in-app-event', lang)
        os.makedirs(out, exist_ok=True)
        for kind, (w, h) in {'card': (1920, 1080), 'details': (1080, 1920)}.items():
            with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf8') as f:
                f.write(page(kind, lang, shots, w, h))
            target = os.path.join(out, f'{kind}-{w}x{h}.png')
            subprocess.run([CHROME, '--headless=new', f'--screenshot={target}', f'--window-size={w},{h}',
                            '--force-device-scale-factor=1', '--hide-scrollbars', '--allow-file-access-from-files',
                            '--virtual-time-budget=3000', f'file://{f.name}'], check=True, capture_output=True)
            os.unlink(f.name)
            # App Store Connect rejects images with an alpha channel.
            Image.open(target).convert('RGB').save(target, optimize=True)
            print(target, Image.open(target).size)

if __name__ == '__main__':
    main()
