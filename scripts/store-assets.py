# Build store listing images in docs/store/ from the icon drawing and docs/screenshots/:
#   logo-300.png           300x300 store logo (Edge)
#   promo-small-440x280.png small promotional tile (Edge, Chrome)
#   screenshot-N.png       1280x800 screenshots (Edge, Chrome)
# Usage: python3 scripts/store-assets.py   (run `npm run screenshots` first)
import os, runpy, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'docs', 'screenshots')
OUT = os.path.join(ROOT, 'docs', 'store')
os.makedirs(OUT, exist_ok=True)

ESP, GOLD, CREAM, PAPER, MUTED = '#24170e', '#c9a063', '#f3e6cf', '#efe7da', '#a8936f'
FONTS = '/usr/share/fonts/truetype/noto/'
bold = lambda size: ImageFont.truetype(FONTS + 'NotoSans-Bold.ttf', size)
regular = lambda size: ImageFont.truetype(FONTS + 'NotoSans-Regular.ttf', size)

# Reuse the icon drawing (512x512 `img`) from icons.py without touching src/icons.
with tempfile.TemporaryDirectory() as tmp:
    argv, sys.argv = sys.argv, ['icons.py', tmp]
    icon = runpy.run_path(os.path.join(ROOT, 'scripts', 'icons.py'))['img']
    sys.argv = argv

icon.resize((300, 300), Image.LANCZOS).save(os.path.join(OUT, 'logo-300.png'))


def tracked(draw, xy, text, font, fill, spacing):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + spacing


# Small promo tile: espresso band, gold rule, icon, wordmark, tracked tagline.
tile = Image.new('RGB', (440, 280), ESP)
d = ImageDraw.Draw(tile)
d.rectangle([0, 274, 439, 279], fill=GOLD)
tile.paste(icon.resize((120, 120), Image.LANCZOS), (36, 62), icon.resize((120, 120), Image.LANCZOS))
d.text((178, 70), 'Penwright', font=bold(42), fill=CREAM)
tracked(d, (180, 130), 'WRITING ASSISTANT', bold(13), GOLD, 3)
d.text((180, 158), 'Grammar fixes and tone', font=regular(16), fill=MUTED)
d.text((180, 180), 'rewrites with your own LLM', font=regular(16), fill=MUTED)
tile.save(os.path.join(OUT, 'promo-small-440x280.png'))

# Screenshots: Edge and Chrome accept 1280x800. Page shots are 1160x720 @2x (~16:10):
# scale to 800 high and crop the overflow from the right edge (empty page background).
# Options and popup are taller, so center them on a cream canvas with an espresso band.
def page_shot(name):
    im = Image.open(os.path.join(SHOTS, name)).convert('RGB')
    w = round(im.width * 800 / im.height)
    return im.resize((w, 800), Image.LANCZOS).crop((0, 0, 1280, 800))


def framed(name, height):
    im = Image.open(os.path.join(SHOTS, name)).convert('RGB')
    im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    canvas = Image.new('RGB', (1280, 800), PAPER)
    d = ImageDraw.Draw(canvas)
    d.rectangle([0, 0, 1279, 59], fill=ESP)
    d.rectangle([0, 60, 1279, 61], fill=GOLD)
    tracked(d, (40, 20), 'PENWRIGHT', bold(16), GOLD, 4)
    x, y = (1280 - im.width) // 2, 62 + (738 - im.height) // 2
    d.rectangle([x - 1, y - 1, x + im.width, y + im.height], outline='#c9b79c')
    canvas.paste(im, (x, y))
    return canvas


shots = [
    page_shot('corrections.png'),
    page_shot('rewrite.png'),
    page_shot('corrections-dark.png'),
    framed('options.png', 700),
    framed('popup.png', 640),
    page_shot('corrections-github.png'),
]
for i, im in enumerate(shots, 1):
    im.save(os.path.join(OUT, f'screenshot-{i}.png'))
print(f'store assets written to {OUT}')
