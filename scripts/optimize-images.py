"""Convierte public/img/*.png|jpg a WebP (1600 px y 800 px) y borra los originales."""
import os, sys
from PIL import Image
d = sys.argv[1]
before = after = 0
for f in sorted(os.listdir(d)):
    base, ext = os.path.splitext(f)
    if ext.lower() not in ('.png', '.jpg', '.jpeg'): continue
    src = os.path.join(d, f); before += os.path.getsize(src)
    im = Image.open(src)
    im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    for w, suffix in ((1600, ''), (800, '-800')):
        c = im.copy()
        if c.width > w: c.thumbnail((w, w * 10), Image.LANCZOS)
        out = os.path.join(d, f'{base}{suffix}.webp')
        c.save(out, 'WEBP', quality=80, method=6)
        after += os.path.getsize(out)
    os.remove(src)
print(f'{before/1e6:.1f} MB -> {after/1e6:.1f} MB')
