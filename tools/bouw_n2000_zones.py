# Bouwt data/n2000-zones.geojson: de voorgestelde zones (500 of 1000 m) rond de Natura 2000-gebieden
# uit de voorlopige lijst van het kabinet ("Weer ruimte voor boer, natuur en bouw", juni 2026,
# verdiepingsbijlage Tweede Kamer 2026D33111, bijlage 1). Bron geometrie: PDOK rvo/natura2000 (WFS).
# Gebruik: python3 tools/bouw_n2000_zones.py
import json,urllib.request,urllib.parse
from shapely.geometry import shape,mapping
from shapely.ops import unary_union
from shapely import transform
from pyproj import Transformer
LIJST=[l.split('|') for l in open(__file__.replace('bouw_n2000_zones.py','n2000_zones_lijst.txt'),encoding='utf-8').read().split('\n') if l.strip()]
q=urllib.parse.urlencode(dict(service='WFS',version='2.0.0',request='GetFeature',typeNames='natura2000:natura2000',outputFormat='application/json',srsName='EPSG:28992',count=1000))
d=json.load(urllib.request.urlopen('https://service.pdok.nl/rvo/natura2000/wfs/v1_0?'+q,timeout=300))
tr=Transformer.from_crs(28992,4326,always_xy=True)
norm=lambda s:s.lower().replace('ë','e')
fs=[]
for prov,naam,zone in LIJST:
    m=[f for f in d['features'] if (f['properties']['naamN2K']=='Veluwe' if naam=='Veluwe' else norm(naam) in norm(f['properties']['naamN2K']))]
    g=unary_union([shape(f['geometry']) for f in m]).buffer(0)
    z=g.buffer(int(zone),8).difference(g).simplify(10)
    z=transform(z,lambda c:__import__('numpy').column_stack(tr.transform(c[:,0],c[:,1])))
    mp=mapping(z)
    def rnd(o): return round(o,5) if isinstance(o,float) else [rnd(x) for x in o] if isinstance(o,(list,tuple)) else o
    mp['coordinates']=rnd(mp['coordinates'])
    fs.append(dict(type='Feature',properties=dict(naam=m[0]['properties']['naamN2K'],provincie=prov,zone=int(zone)),geometry=mp))
json.dump(dict(type='FeatureCollection',bron='Voorlopige lijst kabinet, verdiepingsbijlage Tweede Kamer 2026D33111 (juni 2026); geometrie PDOK Natura 2000',features=fs),open('data/n2000-zones.geojson','w'),separators=(',',':'),ensure_ascii=False)
print(len(fs),'zones')
