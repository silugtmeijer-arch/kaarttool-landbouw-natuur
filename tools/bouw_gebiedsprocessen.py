"""Bouwt data/gebiedsprocessen.geojson uit data/gebiedsprocessen-bron.json.

Geometrie per gebied (veld 'geo'):
  {"gem": [...]}            vereniging van gemeentegrenzen (PDOK bestuurlijke gebieden)
  {"prov": "Naam"}          provinciegrens
  {"land": true}            landgebied Nederland
  {"n2k": [...], "buf": m}  Natura 2000-gebieden met een rand van m meter; optioneel "clip": gemeentenaam

Gebruik: python3 tools/bouw_gebiedsprocessen.py <map met PDOK-json in EPSG:28992>
In die map: Gemeentegebied.rd.json, Provinciegebied.rd.json, Landgebied.rd.json, n2k.json
(WFS GetFeature, outputFormat=application/json, srsName=EPSG:28992). Vereist shapely en pyproj.
"""
import json, sys, os
from shapely.geometry import shape, mapping
from shapely.ops import unary_union, transform
from pyproj import Transformer

map_ = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bron = json.load(open(os.path.join(root, 'data', 'gebiedsprocessen-bron.json'), encoding='utf-8'))
lees = lambda f: json.load(open(os.path.join(map_, f), encoding='utf-8'))['features']
gem = {f['properties']['naam']: shape(f['geometry']) for f in lees('Gemeentegebied.rd.json')}
prov = {f['properties']['naam']: shape(f['geometry']) for f in lees('Provinciegebied.rd.json')}
land = unary_union([shape(f['geometry']) for f in lees('Landgebied.rd.json')])
n2k = {}
for f in lees('n2k.json'):
    n2k.setdefault(f['properties']['naamN2K'], []).append(shape(f['geometry']))
naar_wgs = Transformer.from_crs('EPSG:28992', 'EPSG:4326', always_xy=True).transform

def afronden(g, n=5):
    def r(c):
        if isinstance(c[0], (int, float)):
            return [round(c[0], n), round(c[1], n)]
        return [r(x) for x in c]
    g['coordinates'] = r(g['coordinates'])
    return g

uit, fout = [], []
for gb in bron['gebieden']:
    geo = gb.pop('geo')
    try:
        if 'gem' in geo:
            g = unary_union([gem[n] for n in geo['gem']])
            gb.setdefault('begrenzing', 'Gemeentegrenzen: ' + ', '.join(geo['gem']) + ' (benadering)')
        elif 'prov' in geo:
            g = prov[geo['prov']]
            gb.setdefault('begrenzing', 'Hele provincie')
        elif 'land' in geo:
            g = land
            gb.setdefault('begrenzing', 'Heel Nederland')
        else:
            g = unary_union([p for n in geo['n2k'] for p in n2k[n]]).buffer(geo.get('buf', 0))
            if 'clip' in geo:
                g = g.intersection(gem[geo['clip']])
    except KeyError as e:
        fout.append(f"{gb['id']}: onbekende naam {e}")
        continue
    tol = 250 if gb['niveau'] in ('provincie', 'rijk') and ('prov' in geo or 'land' in geo) else 60
    g = g.simplify(tol, preserve_topology=True).buffer(0)
    gb['ha'] = round(g.area / 10000)
    uit.append({'type': 'Feature', 'properties': gb, 'geometry': afronden(mapping(transform(naar_wgs, g)))})

if fout:
    sys.exit('Fouten:\n' + '\n'.join(fout))
volgorde = {'gebied': 0, 'provincie': 1, 'rijk': 2}
uit.sort(key=lambda f: volgorde[f['properties']['niveau']])
fc = {'type': 'FeatureCollection', 'gecheckt': bron['gecheckt'],
      'bron': 'Samengesteld uit pdf\'s en webpagina\'s van rijk en provincies (zie bronnen per gebied). Begrenzing vaak benaderd met PDOK-gemeentegrenzen of Natura 2000 + rand.',
      'features': uit}
p = os.path.join(root, 'data', 'gebiedsprocessen.geojson')
json.dump(fc, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(uit), 'gebieden,', os.path.getsize(p) // 1024, 'kB')
