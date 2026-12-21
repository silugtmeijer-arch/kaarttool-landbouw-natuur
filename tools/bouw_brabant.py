# Bouwt data/nb-ambitie.geojson en data/nb-anlb.geojson uit de downloads van het natuurbeheerplan Noord-Brabant
# (atlas.brabant.nl; Brabant heeft geen open WMS). Gebruik: python3 tools/bouw_brabant.py
# Datasets: 07414624-... Natuurbeheertypen (Ambitiekaart), efdfcb20-... Zoekgebied Agrarisch.
import io,zipfile,urllib.request
def haal(uuid):
    z=zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(f'https://atlas.brabant.nl/data_download/geojson/{uuid}.zip',timeout=600).read()))
    import json;return json.loads(z.read([n for n in z.namelist() if n.endswith('.json')][0]))
import json,re
from shapely.geometry import shape,mapping
from shapely.ops import unary_union,transform
from pyproj import Transformer
from collections import defaultdict
d=haal('07414624-1583-4ead-9130-7454b516fdfb')
g=defaultdict(list);oms={}
for f in d['features']:
    c=(f['properties']['AMBITIE_BEHEERTYPE'] or '')[:6]
    if not re.match(r'[NL]\d\d\.\d\d',c): continue
    try:g[c].append(shape(f['geometry']).buffer(0))
    except Exception: pass
    o=f['properties']['AMBITIE_OMSCHRIJVING'] or c
    oms.setdefault(c,re.sub(r'\s+',' ',o.split(' Zoekgebied')[0] if c=='N00.01' else o))
tr=Transformer.from_crs(28992,4326,always_xy=True).transform
def rnd(o):
    if isinstance(o,float): return round(o,5)
    if isinstance(o,(list,tuple)): return [rnd(x) for x in o]
    return o
fs=[]
for c,gs in sorted(g.items()):
    u=unary_union(gs).simplify(4)
    u=u.buffer(0)
    # kleine stukjes weg
    if u.geom_type=='MultiPolygon': u=type(u)([p for p in u.geoms if p.area>=200])
    if u.is_empty: continue
    m=mapping(transform(tr,u));m['coordinates']=rnd(m['coordinates'])
    fs.append(dict(type='Feature',properties=dict(code=c,naam=('N00.01 Nog om te vormen naar natuur' if c=='N00.01' else oms[c])),geometry=m))
    print(c,len(gs),round(u.area/1e4),'ha',flush=True)
json.dump(dict(type='FeatureCollection',bron='Provincie Noord-Brabant, Natuurbeheerplan: Natuurbeheertypen (Ambitiekaart), ontwerp NBP 2027 en kaartaanpassingen april 2026, atlas.brabant.nl',features=fs),open('data/nb-ambitie.geojson','w'),separators=(',',':'))

# ---- zoekgebied agrarisch ----
d=haal('efdfcb20-87e7-476e-9f5f-b216865af790')
g=defaultdict(list)
for f in d['features']:
    c=f['properties']['AGRARISCHNATUURTYPE']
    try:g[c].append(shape(f['geometry']).simplify(5).buffer(0))
    except Exception: pass
del d
tr=Transformer.from_crs(28992,4326,always_xy=True).transform
def rnd(o):
    if isinstance(o,float): return round(o,5)
    if isinstance(o,(list,tuple)): return [rnd(x) for x in o]
    return o
N={'A11':'A11 Open grasland','A12':'A12 Open akkerland','A15':'A15 Dooradering'}
fs=[]
for c,gs in sorted(g.items()):
    u=unary_union(gs).simplify(8).buffer(0)
    if u.geom_type=='MultiPolygon': u=type(u)([p for p in u.geoms if p.area>=500])
    m=mapping(transform(tr,u));m['coordinates']=rnd(m['coordinates'])
    fs.append(dict(type='Feature',properties=dict(code=c,naam=N.get(c,c)),geometry=m));print(c,round(u.area/1e4),flush=True)
json.dump(dict(type='FeatureCollection',bron='Provincie Noord-Brabant, Natuurbeheerplan: Zoekgebied Agrarisch (ontwerp NBP 2027, april 2026), atlas.brabant.nl',features=fs),open('data/nb-anlb.geojson','w'),separators=(',',':'))
