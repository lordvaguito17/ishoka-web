"""Limpieza de textos de productos copiados de Framer (ortografía y espacios)."""
import json, re, sys
p = sys.argv[1]
data = json.load(open(p))
for x in data:
    d = x['description']
    d = re.sub(r'\s+([,.;:])', r'\1', d)
    d = d.replace('Cemento óptimo', 'Concreto óptico').replace('cemento óptimo', 'concreto óptico')
    d = re.sub(r'\s{2,}', ' ', d).strip()
    x['description'] = d
    pr = x['presentation'].strip().rstrip('.')
    x['presentation'] = '1 Pza' if pr == 'Pza' else pr
    x['size'] = x['size'].replace(' x ', ' × ')
json.dump(data, open(p, 'w'), ensure_ascii=False, indent=1)
print('ok', len(data))

# Corrige categoría por prefijo de código (SS = acero inoxidable, ACR = acrílico)
data = json.load(open(p))
for x in data:
    if x['code'].startswith('SS'): x['category'] = 'inoxidable'
    if x['code'].startswith('ACR'): x['category'] = 'acrilicos'
    if x['description'].lower().startswith('lambr'): x['category'] = 'flexible'  # Midnight Linear = lambrín
json.dump(data, open(p, 'w'), ensure_ascii=False, indent=1)
cp = p.replace('products.json', 'categories.json')
cats = json.load(open(cp))
for c in cats: c['count'] = sum(1 for x in data if x['category'] == c['slug'])
json.dump(cats, open(cp, 'w'), ensure_ascii=False, indent=1)
print([(c['slug'], c['count']) for c in cats])

# Galería propia: la foto principal + fotos que no se repiten en otras fichas
# (en Framer cada ficha incluía las tarjetas de productos relacionados)
import collections
data = json.load(open(p))
freq = collections.Counter(i for x in data for i in set(x['images']))
for x in data:
    own = [x['images'][0]] + [i for i in x['images'][1:] if freq[i] == 1 and not i.startswith('http')]
    x['images'] = own
json.dump(data, open(p, 'w'), ensure_ascii=False, indent=1)
print('galerías', collections.Counter(len(x['images']) for x in data))
# Agrega el render de Shopify de la variante como vista extra
data = json.load(open(p))
for x in data:
    si = x['shopify']['variants'][0].get('image')
    if si and si not in x['images']: x['images'].append(si)
json.dump(data, open(p, 'w'), ensure_ascii=False, indent=1)
