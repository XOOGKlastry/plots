import argparse,json, sys, urllib.request
from datetime import date
from osgeo import ogr,osr
from pathlib import Path
from collections import defaultdict
parser = argparse.ArgumentParser(description="Budowa warstwy obszarów PSI z PRG; wymaga Python GDAL (osgeo).")
parser.add_argument("--prg", type=Path, help="Lokalny GeoJSON PRG; bez opcji pobierz z oficjalnego API")
parser.add_argument("--date", required=True, help="Data pobrania PRG w formacie YYYY-MM-DD")
args = parser.parse_args()
assert date.fromisoformat(args.date)
root = Path(__file__).resolve().parents[1]
out = root / 'docs/data/inwestycje'
if args.prg:
 f=json.loads(args.prg.read_text())['features']
else:
 f=[]
 for offset in range(0,380,20):
  url='https://ogcapi.geoportal.gov.pl/res/ims/maps/PRG/apiFeatures/collections/GranicaPowiatu/items?f=json&limit=20&offset='+str(offset)
  with urllib.request.urlopen(url,timeout=120) as response:
   data=json.load(response)
  assert data['numberMatched']==380 and len(data['features'])==20
  f+=data['features']
assert len(f)==380 and len({q['properties']['kod'] for q in f})==380
out.mkdir(parents=True,exist_ok=True)
a=[(q['properties']['kod'],q['properties']['nazwaJednostki']) for q in f]; xwalk={}; zones={}
for i,r in enumerate((root / 'scripts/psi-powiaty-ustawa.txt').open(),1):
 name,vals=r.strip().split('|'); zones[i]={'id':i,'name':name,'codes':[]}
 for val in vals.split(','):
  x,_,v=val.partition(':'); m=[q for q in a if q[1].removeprefix('powiat ').casefold()==x.casefold() and (not v or q[0].startswith(v))]; assert len(m)==1, (val,m)
  code,powiat=m[0]; assert code not in xwalk; xwalk[code]={'name':powiat,'zone':i}; zones[i]['codes'].append(code)
assert len(xwalk)==380
for z in zones.values(): z['codes'].sort()
for i,old in [(1,'SSE EURO-PARK MIELEC'),(2,'Tarnobrzeska SSE EURO-PARK WISŁOSAN'),(8,'Słupska SSE')]: zones[i]['name2018']=old
(out / 'psi-powiaty.json').write_text(json.dumps({'source':'Dz.U. 2026 poz. 1641; Dz.U. 2018 poz. 1698; GUGiK PRG','date':args.date,'zones':list(zones.values()),'powiaty':xwalk},ensure_ascii=False,separators=(',',':'))+'\n')
osr.UseExceptions()
srs=lambda n: (lambda s: (s.ImportFromEPSG(n),s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER),s)[2])(osr.SpatialReference())
a2b=osr.CoordinateTransformation(srs(4326),srs(2180)); b2a=osr.CoordinateTransformation(srs(2180),srs(4326)); groups=defaultdict(list)
for q in f:
 g=ogr.CreateGeometryFromJson(json.dumps(q['geometry'])); g.Transform(a2b)
 if not g.IsValid(): g=g.MakeValid()
 groups[xwalk[q['properties']['kod']]['zone']].append(g)
features=[]
for i,gs in sorted(groups.items()):
 g=ogr.Geometry(ogr.wkbMultiPolygon)
 for sub in gs:
  for p in (sub if sub.GetGeometryName()=='MULTIPOLYGON' else [sub]):
   assert p.GetGeometryName()=='POLYGON'; g.AddGeometry(p)
 g=g.UnionCascaded(); assert g.IsValid(),i
 area=g.GetArea(); g=g.SimplifyPreserveTopology(200); assert g.IsValid() and abs(g.GetArea()-area)/area < .005, (i,area,g.GetArea())
 g.Transform(b2a)
 p=zones[i]; geom=json.loads(g.ExportToJson(options=['COORDINATE_PRECISION=5'])); assert geom['type'] in ['Polygon','MultiPolygon']
 features.append({'type':'Feature','properties':{'zone':i,'countyCount':len(p['codes'])},'geometry':geom}); print(i,len(p['codes']),round(area/1e6),flush=True)
(out / 'psi.geojson').write_text(json.dumps({'type':'FeatureCollection','features':features},ensure_ascii=False,separators=(',',':'))+'\n')
