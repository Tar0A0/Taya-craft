"""Turn rendered PNGs into the page's images. python export.py RENDER_DIR ../assets/game"""
import glob, os, sys
from PIL import Image

src, out = sys.argv[1:3]
size = {'logo': 1200, 'railcut': 1500, 'cloud': 640}
for f in sorted(glob.glob(src + '/*.png')):
    n = os.path.basename(f)[:-4]
    im = Image.open(f).convert('RGBA')
    if n.startswith('who_'):                    # portrait: head and shoulders
        x0, y0, x1, y1 = im.getbbox()
        d = int((y1 - y0) * .66)
        cx = (x0 + x1) // 2
        im = im.crop((cx - d // 2, y0 - d // 30, cx + d - d // 2, y0 - d // 30 + d))
    elif n in ('logo', 'cloud'):                # trim the empty border
        im = im.crop(im.getbbox())
    elif not n.startswith('room') and n != 'railcut':      # square, with the item filling it
        x0, y0, x1, y1 = im.getbbox()
        d = int(max(x1 - x0, y1 - y0) * 1.05)
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        im = im.crop((cx - d // 2, cy - d // 2, cx + d - d // 2, cy + d - d // 2))
    w = size.get(n, 1400 if n.startswith('room') else 420)
    if w < im.width:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{out}/{n}.webp', quality=86, method=6)
    print(n, im.size, os.path.getsize(f'{out}/{n}.webp') // 1024, 'KB')
sky = Image.new('RGB', (1200, 630), '#8ed6ff')
room, logo = (Image.open(f'{src}/{n}.png').convert('RGBA') for n in ('room-starter', 'logo'))
room.thumbnail((760, 760), Image.LANCZOS)
logo = logo.crop(logo.getbbox())
logo.thumbnail((440, 440), Image.LANCZOS)
sky.paste(room, (440, -10), room)
sky.paste(logo, (50, 170), logo)
sky.save(out + '/og.jpg', quality=88)
