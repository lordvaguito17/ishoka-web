"""Genera las fichas técnicas PDF por categoría en public/fichas/.

Uso (desde la raíz del repo):
    python3 scripts/fichas/build.py
Requiere Pillow y Node con Playwright (Chromium). Lee src/data/products.json y
scripts/fichas/contenido.py; descarga las fotos de variantes de color a una caché temporal.
"""
import base64, html, io, json, os, subprocess, sys, tempfile, urllib.request
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.dirname(__file__))
from contenido import FICHAS, GARANTIA  # noqa: E402

OUT = os.path.join(ROOT, 'public', 'fichas')
CACHE = os.path.join(tempfile.gettempdir(), 'ishoka-fichas-cache')
TMP = os.path.join(tempfile.gettempdir(), 'ishoka-fichas-html')
REV = 'Rev. diciembre 2026'

# Nombre de archivo público por categoría (slug del sitio -> archivo)
ARCHIVO = {
    'piedra-flexible': 'piedra-flexible', 'charcoal': 'panel-wpc', 'pu': 'panel-pu',
    'aluminio': 'aluminio-decorativo', 'inoxidable': 'acero-inoxidable', 'acrilicos': 'acrilicos',
    'optico': 'concreto-optico', 'celosias': 'celosias', 'rattan': 'ratan', 'flexible': 'lambrin-wpc',
}
COLOR = {'White': 'Blanco', 'Cafe': 'Café', 'Silver': 'Plata', 'Purple': 'Morado'}

def esc(s):
    return html.escape(str(s))

def thumb(src, size):
    """Devuelve la imagen como data URI JPEG recortada al cuadrado."""
    os.makedirs(CACHE, exist_ok=True)
    if src.startswith('http'):
        path = os.path.join(CACHE, os.path.basename(src.split('?')[0]))
        if not os.path.exists(path):
            urllib.request.urlretrieve(src, path)
    else:
        small = src.replace('.webp', '-800.webp')
        path = os.path.join(ROOT, 'public', (small if os.path.exists(os.path.join(ROOT, 'public', small.lstrip('/'))) else src).lstrip('/'))
    im = Image.open(path).convert('RGB')
    s = min(im.size)
    l, t = (im.width - s) // 2, (im.height - s) // 2
    im = im.crop((l, t, l + s, t + s)).resize((size, size), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=82, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

def modelos(prods):
    """Un mosaico por modelo; los productos con varios colores se abren en un mosaico por color."""
    out = []
    for p in prods:
        vs = p['shopify']['variants']
        if len(vs) > 1:
            for v in vs:
                out.append((p['name'], p['code'], COLOR.get(v['title'], v['title']), v.get('image') or p['images'][0]))
        else:
            out.append((p['name'], p['code'], '', p['images'][0]))
    return out

CSS = """
@font-face { font-family: 'Uncut Sans'; src: url('%(fonts)s/UncutSans-Medium.woff2') format('woff2'); font-weight: 500; }
@font-face { font-family: 'Uncut Sans'; src: url('%(fonts)s/UncutSans-Semibold.woff2') format('woff2'); font-weight: 600; }
@page { size: Letter; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font: 500 9.6pt/1.38 'Uncut Sans', system-ui, sans-serif; color: #000; letter-spacing: -0.01em; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 8.5in; height: 11in; background: #EAE9E5; padding: 11mm 12mm 9mm; display: flex; flex-direction: column; page-break-after: always; overflow: hidden; }
.page:last-child { page-break-after: auto; }
.top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: baseline; border-bottom: 1px solid #000; padding-bottom: 3mm; font-weight: 600; font-size: 10.5pt; }
.top .c { text-align: center; } .top .r { text-align: right; color: #555; font-weight: 500; font-size: 9pt; }
.logo { font-size: 13pt; letter-spacing: -0.03em; }
main { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.foot { border-top: 1px solid #000; padding-top: 2.5mm; display: flex; justify-content: space-between; font-size: 7.6pt; color: #444; gap: 6mm; }
.foot .leg { max-width: 60%%; }
h1 { font-weight: 600; font-size: 34pt; line-height: 1; letter-spacing: -0.035em; margin: 0; }
h2 { font-weight: 600; font-size: 13pt; letter-spacing: -0.02em; margin: 0 0 3mm; }
.kicker { font-weight: 600; font-size: 9pt; text-transform: uppercase; letter-spacing: 0.04em; color: #555; margin-bottom: 3mm; }
.hero { display: grid; grid-template-columns: 1fr 72mm; gap: 8mm; padding: 8mm 0 7mm; border-bottom: 1px solid #000; }
.hero p { font-size: 11.2pt; line-height: 1.32; margin: 5mm 0 0; font-weight: 600; letter-spacing: -0.015em; }
.hero .usos { font-weight: 500; font-size: 9.6pt; color: #333; margin-top: 4mm; }
.hero img { width: 72mm; height: 72mm; object-fit: cover; display: block; }
.hero.sm { grid-template-columns: 1fr 50mm; padding: 6mm 0 5mm; }
.hero.sm img { width: 50mm; height: 50mm; }
.hero.sm h1 { font-size: 28pt; }
.hero.sm p { margin-top: 3.5mm; }
.hero.sm .usos { margin-top: 2.5mm; }
.specs { width: 100%%; border-collapse: collapse; margin-top: 6mm; }
.specs td { border-bottom: 1px solid #000; padding: 2.2mm 0; vertical-align: top; }
.specs tr:first-child td { border-top: 1px solid #000; }
.specs.tight td { padding: 1.5mm 0; }
.specs td.k { width: 48mm; color: #555; }
.specs td.v { font-weight: 600; }
.specs td.s { width: 22mm; text-align: right; }
.tag { display: inline-block; background: #DEDDD6; border-radius: 99px; padding: 0.4mm 2.2mm; font-size: 7.2pt; font-weight: 600; color: #333; }
.tag.c { background: #000; color: #EAE9E5; }
.grid { display: grid; gap: 4mm 4mm; margin-top: 2mm; }
.tile img { width: 100%%; aspect-ratio: 1; object-fit: cover; display: block; background: #F3F3F5; }
.tile .n { font-weight: 600; margin-top: 1.6mm; line-height: 1.15; }
.tile .m { color: #555; font-size: 8.2pt; }
.mhead { display: flex; justify-content: space-between; align-items: baseline; padding: 6mm 0 3mm; }
.mhead span { color: #555; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 0; border-top: 1px solid #000; margin-top: 6mm; flex: 1; }
.two > div { padding: 5mm 0 0; }
.two > div + div { border-left: 1px solid #000; padding-left: 6mm; }
.two > div:first-child { padding-right: 6mm; }
ol { margin: 0; padding: 0; list-style: none; counter-reset: s; }
ol li { counter-increment: s; display: grid; grid-template-columns: 7mm 1fr; padding: 1.6mm 0; border-bottom: 1px solid #c9c8c2; }
ol li:before { content: counter(s, decimal-leading-zero); font-weight: 600; }
.blk { margin-bottom: 5mm; }
.blk p { margin: 0; }
.note { margin-top: auto; background: #DEDDD6; border-radius: 3mm; padding: 3.5mm 4mm; font-size: 8.4pt; }
"""

def tile_grid(tiles, cols, size, head):
    t = ''.join(
        f'<div class="tile"><img src="{thumb(src, size)}" alt=""><div class="n">{esc(name)}</div>'
        f'<div class="m">{esc(" · ".join(x for x in (code, color) if x))}</div></div>' for name, code, color, src in tiles)
    return f'{head}<div class="grid" style="grid-template-columns:repeat({cols},1fr)">{t}</div>'

def page(head, body, n, total, leg=True):
    legend = ('<span class="leg"><span class="tag">Típico</span> valor de referencia del mercado para este tipo de material, '
              'pendiente de confirmar con la ficha del fabricante. <span class="tag c">Calculado</span> derivado de medidas ISHOKA. '
              'Sin etiqueta: dato ISHOKA.</span>') if leg else '<span></span>'
    return f'''<section class="page">
<div class="top"><span class="logo">ishōka</span><span class="c">Ficha técnica · {esc(head)}</span><span class="r">{n} / {total}</span></div>
<main>{body}</main>
<div class="foot">{legend}<span style="text-align:right;white-space:nowrap">ishoka.mx · contacto@ishoka.mx · WhatsApp 81 3406 0801<br>@ishoka.mex · Monterrey, Nuevo León · {REV}</span></div>
</section>'''

def build(cat, prods, f):
    tiles = modelos(prods)
    compact = len(tiles) <= 6  # pocas piezas: los modelos van en la portada y la ficha queda en 2 páginas
    per = 20
    chunks = [] if compact else [tiles[i:i + per] for i in range(0, len(tiles), per)]
    total = 2 + len(chunks)
    pages = []
    # 1. Portada y especificaciones
    rows = ''.join(
        f'<tr><td class="k">{esc(k)}</td><td class="v">{esc(v)}</td><td class="s">'
        + ('<span class="tag">Típico</span>' if s == 't' else '<span class="tag c">Calculado</span>' if s == 'c' else '')
        + '</td></tr>' for k, v, s in f['specs'])
    body = f'''<div class="hero{' sm' if compact else ''}"><div><div class="kicker">Ficha técnica de categoría</div><h1>{esc(f['titulo'])}</h1>
<p>{esc(f['resumen'])}</p><p class="usos"><b>Usos:</b> {esc(f['usos'])}</p>
<p class="usos"><b>Modelos en esta ficha:</b> {len(tiles)} ({len(prods)} productos{' y sus colores' if len(tiles) > len(prods) else ''}).</p></div>
<img src="{thumb(prods[0]['images'][0], 640)}" alt=""></div>
<h2 style="margin-top:{'4mm' if compact else '6mm'}">Especificaciones</h2><table class="specs{' tight' if compact else ''}" style="margin-top:0">{rows}</table>'''
    if compact:
        body += tile_grid(tiles, max(4, len(tiles)), 300, f'<div class="mhead"><h2 style="margin:0">Modelos disponibles</h2><span>{len(tiles)} modelos</span></div>')
    pages.append(page(f['titulo'], body, 1, total))
    # 2. Modelos
    for i, ch in enumerate(chunks):
        cont = f' <span>(continuación)</span>' if i else ''
        body = tile_grid(ch, 5, 300, f'<div class="mhead"><h2 style="margin:0">Modelos disponibles{cont}</h2>'
                         f'<span>{len(tiles)} modelos · código y color en cada pieza</span></div>')
        body += ('<div class="note" style="margin-top:auto">Las fotografías son de referencia: tono y veta varían entre lotes y '
                'pantallas, como en el material natural. Pide muestra física antes de especificar. Compra por lote completo para '
                'mantener uniformidad de tono.</div>')
        pages.append(page(f['titulo'], body, 2 + i, total, leg=False))
    # 3. Instalación, mantenimiento y garantía
    steps = ''.join(f'<li><span>{esc(s)}</span></li>' for s in f['instalacion'])
    body = f'''<div class="two"><div><h2>Instalación paso a paso</h2><ol>{steps}</ol>
<div class="blk" style="margin-top:4mm"><div class="kicker" style="margin-bottom:1.5mm">Herramientas y materiales</div><p>{esc(f['herramientas'])}</p></div></div>
<div><div class="blk"><h2>Mantenimiento</h2><p>{esc(f['mantenimiento'])}</p></div>
<div class="blk"><h2>Almacenaje y manejo</h2><p>{esc(f['almacenaje'])}</p></div>
<div class="blk"><h2>Cálculo de material</h2><p>Mide el área a cubrir en m² y suma 10 % por cortes y desperdicio (15 % en diseños con muchas esquinas, curvas o vanos). En la página de cada producto en ishoka.mx hay una calculadora.</p></div>
<div class="blk"><h2>Garantía</h2><p>{esc(GARANTIA)}</p></div>
<div class="note">Esta ficha es una guía general de la categoría. Las condiciones de cada obra (sustrato, clima, altura, normativa local) pueden requerir otra solución: consulta a un instalador calificado y escríbenos a contacto@ishoka.mx o por WhatsApp al 81&nbsp;3406&nbsp;0801 para asesoría técnica por proyecto.</div></div></div>'''
    pages.append(page(f['titulo'], body, total, total))
    fonts = 'file://' + os.path.join(ROOT, 'public', 'fonts')
    return f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>ISHOKA · Ficha técnica · {esc(f["titulo"])}</title><style>{CSS % {"fonts": fonts}}</style></head><body>{"".join(pages)}</body></html>'

def main():
    products = json.load(open(os.path.join(ROOT, 'src', 'data', 'products.json'), encoding='utf-8'))
    os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
    jobs = []
    for cat, f in FICHAS.items():
        prods = [p for p in products if p['category'] == cat]
        if not prods:
            continue
        src = os.path.join(TMP, ARCHIVO[cat] + '.html')
        open(src, 'w', encoding='utf-8').write(build(cat, prods, f))
        jobs.append([src, os.path.join(OUT, f'ishoka-ficha-tecnica-{ARCHIVO[cat]}.pdf'), f['titulo']])
    subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'pdf.mjs'), json.dumps(jobs)], check=True)
    json.dump({c: f'/fichas/ishoka-ficha-tecnica-{ARCHIVO[c]}.pdf' for c in FICHAS if any(p['category'] == c for p in products)},
              open(os.path.join(ROOT, 'src', 'data', 'fichas.json'), 'w'), indent=1)

if __name__ == '__main__':
    main()
